from datetime import datetime, timezone
import base64
import random
from django.conf import settings
from django.http import HttpResponse
import requests
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import TripAnalysis
from .serializers import AnalyzeRouteRequestSerializer
from .services.geocoding import GeocodingError, geocode_location
from .services.risk_engine import (
    classify_risk_score,
    route_recommendation_sort_key,
)
from .services.router import fetch_three_road_routes
from .services.weather import (
    OPENWEATHER_TILE_URL,
    enrich_checkpoints_with_weather,
    get_dashboard_weather_overview,
    sample_route_checkpoints,
)

# 1x1 transparent PNG returned if radar tile upstream is inactive/401
TRANSPARENT_PNG_BYTES = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)
ALLOWED_RADAR_LAYERS = {"precipitation_new", "wind_new", "clouds_new", "temp_new"}

ROUTE_VISUAL_META = [
    {"id": "route-a", "code": "Route A", "roleLabel": "Fastest Option", "color": "#2563EB"},
    {"id": "route-b", "code": "Route B", "roleLabel": "Corridor Option B", "color": "#14B8A6"},
    {"id": "route-c", "code": "Route C", "roleLabel": "Alternative Option", "color": "#8B5CF6"},
]


def _format_duration(hours_decimal: float) -> str:
    total_minutes = round(hours_decimal * 60)
    hrs = total_minutes // 60
    mins = total_minutes % 60
    return f"{hrs}h {mins:02d}m"


def _parse_departure_utc(date_str: str, time_str: str) -> datetime:
    try:
        dt = datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H:%M")
        return dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)


def _summarize_risk_miles(checkpoints: list, total_distance: int, sampling_interval: int) -> dict:
    counts = {"Low": 0, "Moderate": 0, "High": 0, "Severe": 0, "No Travel": 0}
    for cp in checkpoints:
        counts[cp["riskLevel"]] = counts.get(cp["riskLevel"], 0) + 1

    total_cp = max(1, len(checkpoints))
    low_miles = round((counts["Low"] / total_cp) * total_distance)
    mod_miles = round((counts["Moderate"] / total_cp) * total_distance)
    high_miles = round((counts["High"] / total_cp) * total_distance)
    severe_miles = round((counts["Severe"] / total_cp) * total_distance)
    no_travel_miles = (
        max(sampling_interval, total_distance - (low_miles + mod_miles + high_miles + severe_miles))
        if counts["No Travel"] > 0
        else 0
    )
    avg_score = round(sum(cp["riskScore"] for cp in checkpoints) / total_cp)
    return {
        "lowMiles": low_miles,
        "moderateMiles": mod_miles,
        "highMiles": high_miles,
        "severeMiles": severe_miles,
        "noTravelMiles": no_travel_miles,
        "avgRiskScore": avg_score,
        "riskLevel": classify_risk_score(avg_score),
    }


class HealthCheckView(APIView):
    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "SPOTTER Weather-Aware Truck Routing API",
                "providers": {
                    "geocoding": "Open-Meteo Geocoding + OSM Nominatim",
                    "routing": "OSRM Driving API",
                    "weather": "Open-Meteo Hourly Forecast API",
                },
            }
        )


class AnalyzeRoutesView(APIView):
    def post(self, request):
        serializer = AnalyzeRouteRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        params = serializer.validated_data
        try:
            if params.get("originCoords"):
                o_lat, o_lng = params["originCoords"]
                origin_loc = {
                    "name": params["origin"].strip(),
                    "hub": "Live GPS Location",
                    "lat": round(float(o_lat), 5),
                    "lng": round(float(o_lng), 5),
                    "provider": "browser-gps",
                }
            else:
                origin_loc = geocode_location(params["origin"])

            if params.get("destinationCoords"):
                d_lat, d_lng = params["destinationCoords"]
                dest_loc = {
                    "name": params["destination"].strip(),
                    "hub": "Selected Destination",
                    "lat": round(float(d_lat), 5),
                    "lng": round(float(d_lng), 5),
                    "provider": "browser-coords",
                }
            else:
                dest_loc = geocode_location(params["destination"])
        except GeocodingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        departure_dt = _parse_departure_utc(params["departureDate"], params["departureTime"])
        load_weight = params["loadWeight"]
        sampling_interval = params["samplingInterval"]

        # 1. Fetch 3 real road corridors from OSRM
        road_candidates = fetch_three_road_routes(origin_loc, dest_loc)
        # Sort initial candidates by travel time so Route A is fastest, B/C are alternatives
        road_candidates.sort(key=lambda r: r["estimatedHours"])

        evaluated_routes = []
        weather_providers = set()
        routing_providers = set()

        for idx, road in enumerate(road_candidates[:3]):
            meta = ROUTE_VISUAL_META[idx]
            routing_providers.add(road["provider"])

            sampled_cps = sample_route_checkpoints(
                route_id=meta["id"],
                polyline=road["polyline"],
                total_distance_miles=road["distanceMiles"],
                estimated_hours=road["estimatedHours"],
                sampling_interval=sampling_interval,
                departure_dt=departure_dt,
            )

            checkpoints, wx_provider, timeline = enrich_checkpoints_with_weather(
                route_id=meta["id"],
                checkpoints=sampled_cps,
                load_weight=load_weight,
                polyline=road["polyline"],
                total_distance_miles=road["distanceMiles"],
            )
            weather_providers.add(wx_provider)

            summary = _summarize_risk_miles(
                checkpoints, road["distanceMiles"], sampling_interval
            )

            evaluated_routes.append(
                {
                    "id": meta["id"],
                    "code": meta["code"],
                    "shortTitle": meta["roleLabel"],
                    "corridorName": road["corridorName"],
                    "color": meta["color"],
                    "distanceMiles": road["distanceMiles"],
                    "estimatedHours": road["estimatedHours"],
                    "durationFormatted": _format_duration(road["estimatedHours"]),
                    "polyline": road["polyline"],
                    "checkpoints": checkpoints,
                    "checkpointCount": len(checkpoints),
                    "forecastTimeline": timeline,
                    **summary,
                }
            )

        # 2. Rank dynamically using the 4-tier PDF priority order
        ranked = sorted(evaluated_routes, key=route_recommendation_sort_key)
        recommended_id = ranked[0]["id"]
        fastest_id = min(evaluated_routes, key=lambda r: r["estimatedHours"])["id"]

        final_routes = []
        for route in evaluated_routes:
            is_rec = route["id"] == recommended_id
            if is_rec:
                title = f"{route['code']} – Safest Route"
                status_text = "Recommended • Optimal Safety & ETA Balance"
            elif route["id"] == fastest_id:
                title = f"{route['code']} – Fastest Route"
                status_text = "Fastest ETA • Direct Corridor"
            else:
                title = f"{route['code']} – Alternative Route"
                status_text = "Alternative Freight Corridor"

            final_routes.append(
                {
                    **route,
                    "title": title,
                    "recommended": is_rec,
                    "statusText": status_text,
                }
            )

        rec_route = next(r for r in final_routes if r["recommended"])
        analysis_id = f"ANL-{random.randint(10000, 99999)}"
        trip_code = f"TRP-{random.randint(9100, 9999)}"

        payload = {
            "analysisId": analysis_id,
            "tripId": trip_code,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "source": "django-rest-api",
            "providers": {
                "geocoding": f"{origin_loc['provider']} / {dest_loc['provider']}",
                "routing": ", ".join(sorted(routing_providers)),
                "weather": ", ".join(sorted(weather_providers)),
            },
            "query": {
                "origin": origin_loc["name"],
                "destination": dest_loc["name"],
                "originCoords": [origin_loc["lat"], origin_loc["lng"]],
                "destinationCoords": [dest_loc["lat"], dest_loc["lng"]],
                "originHub": origin_loc["hub"],
                "destinationHub": dest_loc["hub"],
                "departureDate": params["departureDate"],
                "departureTime": params["departureTime"],
                "loadWeight": load_weight,
                "samplingInterval": sampling_interval,
            },
            "recommendedRouteId": recommended_id,
            "routes": final_routes,
        }

        TripAnalysis.objects.create(
            trip_code=trip_code,
            origin=origin_loc["name"],
            destination=dest_loc["name"],
            departure_date=params["departureDate"],
            departure_time=params["departureTime"],
            load_weight=load_weight,
            sampling_interval=sampling_interval,
            selected_route_id=rec_route["id"],
            selected_route_title=rec_route["title"],
            weather_risk=rec_route["riskLevel"],
            risk_score=rec_route["avgRiskScore"],
            duration_formatted=rec_route["durationFormatted"],
            distance_miles=rec_route["distanceMiles"],
            analysis_payload=payload,
        )

        return Response(payload, status=status.HTTP_200_OK)


class TripHistoryListView(APIView):
    def get(self, request):
        trips = TripAnalysis.objects.all()[:50]
        records = [
            {
                "id": t.trip_code,
                "origin": t.origin,
                "destination": t.destination,
                "date": t.departure_date,
                "departureTime": t.departure_time,
                "loadWeight": t.load_weight,
                "selectedRoute": t.selected_route_title,
                "selectedRouteId": t.selected_route_id,
                "weatherRisk": t.weather_risk,
                "riskScore": t.risk_score,
                "duration": t.duration_formatted,
                "distanceMiles": t.distance_miles,
                "samplingInterval": t.sampling_interval,
                "hasFullPayload": bool(t.analysis_payload),
            }
            for t in trips
        ]
        return Response({"trips": records})


class TripDetailView(APIView):
    def get(self, request, trip_code: str):
        trip = TripAnalysis.objects.filter(trip_code=trip_code).first()
        if not trip:
            return Response({"detail": "Trip not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(trip.analysis_payload)


class WeatherOverviewView(APIView):
    def get(self, request):
        try:
            lat = float(request.query_params.get("lat", 11.0168))
            lng = float(request.query_params.get("lng", 76.9558))
        except ValueError:
            lat, lng = 11.0168, 76.9558
        label = request.query_params.get("label", "Coimbatore Corridor")
        data = get_dashboard_weather_overview(lat=lat, lng=lng, label=label)
        return Response(data)


class WeatherRadarTileView(APIView):
    def get(self, request, layer: str, z: int, x: int, y: int):
        api_key = getattr(settings, "OPENWEATHER_API_KEY", "")
        if layer not in ALLOWED_RADAR_LAYERS or not api_key:
            return HttpResponse(TRANSPARENT_PNG_BYTES, content_type="image/png")

        try:
            resp = requests.get(
                OPENWEATHER_TILE_URL.format(layer=layer, z=z, x=x, y=y),
                params={"appid": api_key},
                timeout=6,
            )
            if resp.ok:
                return HttpResponse(
                    resp.content,
                    content_type=resp.headers.get("Content-Type", "image/png"),
                )
        except requests.RequestException:
            pass
        return HttpResponse(TRANSPARENT_PNG_BYTES, content_type="image/png")
