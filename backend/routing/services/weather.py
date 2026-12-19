import logging
import math
from datetime import datetime, timedelta, timezone
from django.conf import settings
import requests

from .risk_engine import evaluate_checkpoint_risk
from .router import haversine_miles

logger = logging.getLogger(__name__)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OPENWEATHER_CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather"
OPENWEATHER_FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast"
OPENWEATHER_TILE_URL = "https://tile.openweathermap.org/map/{layer}/{z}/{x}/{y}.png"


def _cumulative_polyline_distances(polyline: list) -> list:
    cum = [0.0]
    for i in range(1, len(polyline)):
        seg = haversine_miles(
            polyline[i - 1][0], polyline[i - 1][1], polyline[i][0], polyline[i][1]
        )
        cum.append(cum[-1] + seg)
    return cum


def _interpolate_along_road(polyline: list, cum_dists: list, target_ratio: float) -> tuple:
    if not polyline:
        return (39.8283, -98.5795)
    if target_ratio <= 0:
        return (polyline[0][0], polyline[0][1])
    if target_ratio >= 1:
        return (polyline[-1][0], polyline[-1][1])

    total = cum_dists[-1] or 1.0
    target_dist = target_ratio * total
    for i in range(1, len(cum_dists)):
        if cum_dists[i] >= target_dist:
            prev_d = cum_dists[i - 1]
            span = (cum_dists[i] - prev_d) or 1.0
            frac = (target_dist - prev_d) / span
            lat = polyline[i - 1][0] + (polyline[i][0] - polyline[i - 1][0]) * frac
            lng = polyline[i - 1][1] + (polyline[i][1] - polyline[i - 1][1]) * frac
            return (round(lat, 4), round(lng, 4))
    return (polyline[-1][0], polyline[-1][1])


def sample_route_checkpoints(
    route_id: str,
    polyline: list,
    total_distance_miles: int,
    estimated_hours: float,
    sampling_interval: int,
    departure_dt: datetime,
) -> list:
    """Builds checkpoint coordinates and ETAs at exact 10 / 25 / 50 mile intervals."""
    interval = max(10, int(sampling_interval or 25))
    distances = list(range(interval, total_distance_miles, interval))
    if not distances:
        distances = [max(1, total_distance_miles // 2)]

    cum_dists = _cumulative_polyline_distances(polyline)
    checkpoints = []
    for idx, miles in enumerate(distances):
        ratio = miles / max(1, total_distance_miles)
        lat, lng = _interpolate_along_road(polyline, cum_dists, ratio)
        offset_hours = round(estimated_hours * ratio, 2)
        eta_dt = departure_dt + timedelta(hours=offset_hours)
        checkpoints.append(
            {
                "id": f"{route_id}-cp-{idx + 1}",
                "name": f"Corridor Milepost {miles}",
                "shortName": f"MP {miles}",
                "lat": lat,
                "lng": lng,
                "distanceMiles": miles,
                "arrivalOffsetHours": offset_hours,
                "etaIso": eta_dt.strftime("%Y-%m-%dT%H:00"),
                "arrivalTime": eta_dt.strftime("%b %d, %I:%M %p"),
            }
        )
    return checkpoints


def _fetch_openweather_forecast(lat: float, lng: float) -> list:
    api_key = getattr(settings, "OPENWEATHER_API_KEY", "")
    if not api_key:
        return []
    try:
        resp = requests.get(
            OPENWEATHER_FORECAST_URL,
            params={"lat": lat, "lon": lng, "units": "imperial", "appid": api_key},
            timeout=6,
        )
        if resp.ok:
            return resp.json().get("list") or []
        logger.warning("OpenWeatherMap forecast HTTP %s", resp.status_code)
    except requests.RequestException as exc:
        logger.warning("OpenWeatherMap forecast failed: %s", exc)
    return []


def _parse_openweather_slot(slot: dict) -> dict:
    wind_data = slot.get("wind") or {}
    wind_speed = round(float(wind_data.get("speed") or 10))
    wind_gust = round(float(wind_data.get("gust") or wind_speed))
    rain_3h = float((slot.get("rain") or {}).get("3h") or 0.0)
    snow_3h = float((slot.get("snow") or {}).get("3h") or 0.0)
    # Convert 3-hour mm accumulation to in/hr
    rain_in_hr = round((rain_3h / 3.0) / 25.4, 2)
    snow_in_hr = round((snow_3h / 3.0) / 25.4, 2)
    temp_f = round(float((slot.get("main") or {}).get("temp") or 50))
    vis_m = float(slot.get("visibility") or 10000)
    return {
        "windSpeed": wind_speed,
        "windGust": wind_gust,
        "rainfall": rain_in_hr,
        "snowfall": snow_in_hr,
        "temperatureF": temp_f,
        "visibilityMiles": round(max(0.2, vis_m / 1609.34), 1),
    }


def _fetch_open_meteo_batch(points: list, forecast_hours: int = 72) -> list:
    if not points:
        return []

    results = []
    chunk_size = 40
    for start in range(0, len(points), chunk_size):
        chunk = points[start : start + chunk_size]
        lats = ",".join(str(p[0]) for p in chunk)
        lngs = ",".join(str(p[1]) for p in chunk)
        try:
            resp = requests.get(
                OPEN_METEO_URL,
                params={
                    "latitude": lats,
                    "longitude": lngs,
                    "hourly": "wind_speed_10m,wind_gusts_10m,rain,snowfall,temperature_2m,visibility",
                    "wind_speed_unit": "mph",
                    "precipitation_unit": "inch",
                    "temperature_unit": "fahrenheit",
                    "forecast_hours": forecast_hours,
                    "timezone": "UTC",
                },
                timeout=10,
            )
            if resp.ok:
                payload = resp.json()
                if isinstance(payload, dict):
                    results.append(payload)
                elif isinstance(payload, list):
                    results.extend(payload)
                else:
                    results.extend([{} for _ in chunk])
            else:
                logger.warning("Open-Meteo HTTP %s", resp.status_code)
                results.extend([{} for _ in chunk])
        except requests.RequestException as exc:
            logger.warning("Open-Meteo request failed: %s", exc)
            results.extend([{} for _ in chunk])
    return results


def _closest_hour_index(times: list, target_iso_hour: str, fallback_idx: int) -> int:
    if not times:
        return 0
    if target_iso_hour in times:
        return times.index(target_iso_hour)
    return min(max(0, fallback_idx), len(times) - 1)


def _extract_weather_at_index(forecast_item: dict, idx: int) -> dict:
    hourly = forecast_item.get("hourly") or {}
    units = forecast_item.get("hourly_units") or {}
    if not hourly or not hourly.get("time"):
        return None

    safe_idx = min(max(0, idx), len(hourly["time"]) - 1)
    wind = float((hourly.get("wind_speed_10m") or [12])[safe_idx] or 0)
    gust = float((hourly.get("wind_gusts_10m") or [wind])[safe_idx] or wind)
    rain = float((hourly.get("rain") or [0])[safe_idx] or 0)
    raw_snow = float((hourly.get("snowfall") or [0])[safe_idx] or 0)
    snow_unit = (units.get("snowfall") or "cm").lower()
    snow = raw_snow / 2.54 if "cm" in snow_unit else raw_snow

    temp_f = float((hourly.get("temperature_2m") or [45])[safe_idx] or 45)
    vis_m = float((hourly.get("visibility") or [16093])[safe_idx] or 16093)
    vis_miles = round(max(0.2, vis_m / 1609.34), 1)

    return {
        "windSpeed": round(wind),
        "windGust": round(gust),
        "rainfall": round(rain, 2),
        "snowfall": round(snow, 2),
        "temperatureF": round(temp_f),
        "visibilityMiles": vis_miles,
    }


def _synthetic_fallback_weather(route_id: str, ratio: float, offset_hours: float) -> dict:
    bias = 1.25 if route_id == "route-a" else 0.58 if route_id == "route-b" else 0.92
    wave = math.exp(-((ratio - 0.52) / 0.24) ** 2) * bias
    wind = round(12 + wave * 34 + (offset_hours % 5))
    rain = round(max(0.0, (wave - 0.25) * 0.45), 2)
    snow = round(max(0.0, (wave - 0.55) * 1.6), 2)
    return {
        "windSpeed": wind,
        "windGust": round(wind * 1.25),
        "rainfall": rain,
        "snowfall": snow,
        "temperatureF": round(42 - snow * 6),
        "visibilityMiles": round(max(1.0, 10 - snow * 2 - rain * 3), 1),
    }


def enrich_checkpoints_with_weather(
    route_id: str,
    checkpoints: list,
    load_weight: float,
    polyline: list,
    total_distance_miles: int,
) -> tuple:
    """
    Fetches hourly forecasts from Open-Meteo (with OpenWeatherMap backup/gust enrichment
    when OPENWEATHER_API_KEY is active) for each checkpoint at its ETA.
    """
    points = [(cp["lat"], cp["lng"]) for cp in checkpoints]
    forecasts = _fetch_open_meteo_batch(points, forecast_hours=72)
    used_open_meteo = any(bool(f.get("hourly")) for f in forecasts)

    # Probe OpenWeatherMap on key sample points if configured (useful when Open-Meteo throttles cloud IPs)
    owm_samples = {}
    if getattr(settings, "OPENWEATHER_API_KEY", "") and checkpoints:
        sample_indices = sorted({0, len(checkpoints) // 2, len(checkpoints) - 1})
        for s_idx in sample_indices:
            slots = _fetch_openweather_forecast(
                checkpoints[s_idx]["lat"], checkpoints[s_idx]["lng"]
            )
            if slots:
                owm_samples[s_idx] = slots

    used_owm = bool(owm_samples)
    if used_open_meteo and used_owm:
        provider = "open-meteo + openweathermap"
    elif used_open_meteo:
        provider = "open-meteo-live"
    elif used_owm:
        provider = "openweathermap-live"
    else:
        provider = "weather-fallback"

    now_utc = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    enriched = []
    for idx, cp in enumerate(checkpoints):
        forecast_item = forecasts[idx] if idx < len(forecasts) else {}
        times = (forecast_item.get("hourly") or {}).get("time") or []
        fallback_hr_idx = max(0, round(cp["arrivalOffsetHours"]))
        hr_idx = _closest_hour_index(times, cp["etaIso"], fallback_hr_idx)

        wx = _extract_weather_at_index(forecast_item, hr_idx)

        # If Open-Meteo failed/throttled, use nearest OpenWeatherMap sample before synthetic fallback
        if wx is None and owm_samples:
            nearest_key = min(owm_samples.keys(), key=lambda k: abs(k - idx))
            slots = owm_samples[nearest_key]
            slot_idx = min(len(slots) - 1, max(0, round(cp["arrivalOffsetHours"] / 3.0)))
            wx = _parse_openweather_slot(slots[slot_idx])

        if wx is None:
            ratio = cp["distanceMiles"] / max(1, total_distance_miles)
            wx = _synthetic_fallback_weather(route_id, ratio, cp["arrivalOffsetHours"])

        risk = evaluate_checkpoint_risk(
            wind_speed=wx["windSpeed"],
            rainfall=wx["rainfall"],
            snowfall=wx["snowfall"],
            load_weight=load_weight,
        )

        enriched.append({**cp, **wx, **risk})

    timeline = _build_corridor_timeline(
        route_id=route_id,
        polyline=polyline,
        total_distance_miles=total_distance_miles,
        forecasts=forecasts,
        owm_samples=owm_samples,
        checkpoints=enriched,
        load_weight=load_weight,
        now_utc=now_utc,
    )

    return enriched, provider, timeline


def _build_corridor_timeline(
    route_id: str,
    polyline: list,
    total_distance_miles: int,
    forecasts: list,
    owm_samples: dict,
    checkpoints: list,
    load_weight: float,
    now_utc: datetime,
) -> dict:
    segment_count = min(18, max(8, len(polyline) - 1))
    step = (len(polyline) - 1) / segment_count
    seg_indices = [round(i * step) for i in range(segment_count + 1)]
    seg_indices[-1] = len(polyline) - 1

    segments = []
    for s_idx in range(segment_count):
        p1 = polyline[seg_indices[s_idx]]
        p2 = polyline[seg_indices[s_idx + 1]]
        mid = [round((p1[0] + p2[0]) / 2, 4), round((p1[1] + p2[1]) / 2, 4)]
        progress = (s_idx + 0.5) / segment_count
        mile_marker = round(progress * total_distance_miles)

        cp_idx = min(
            len(checkpoints) - 1,
            max(0, round(progress * (len(checkpoints) - 1))),
        )
        forecast_item = forecasts[cp_idx] if cp_idx < len(forecasts) else {}

        hourly_series = []
        for hr in range(49):
            wx = _extract_weather_at_index(forecast_item, hr)
            if wx is None and owm_samples:
                nearest_key = min(owm_samples.keys(), key=lambda k: abs(k - cp_idx))
                slots = owm_samples[nearest_key]
                slot_idx = min(len(slots) - 1, max(0, hr // 3))
                wx = _parse_openweather_slot(slots[slot_idx])
            if wx is None:
                wx = _synthetic_fallback_weather(route_id, progress, hr)
            risk = evaluate_checkpoint_risk(
                wind_speed=wx["windSpeed"],
                rainfall=wx["rainfall"],
                snowfall=wx["snowfall"],
                load_weight=load_weight,
            )
            hourly_series.append(
                {
                    "w": wx["windSpeed"],
                    "r": wx["rainfall"],
                    "s": wx["snowfall"],
                    "lvl": risk["riskLevel"],
                }
            )

        segments.append(
            {
                "id": f"{route_id}-seg-{s_idx}",
                "positions": [p1, p2],
                "midpoint": mid,
                "mileMarker": mile_marker,
                "hourly": hourly_series,
            }
        )

    return {
        "baseUtc": now_utc.isoformat(),
        "segments": segments,
    }


def get_dashboard_weather_overview(lat: float, lng: float, label: str = "Corridor Hub") -> dict:
    """
    Returns live Dashboard Weather Overview cards using OpenWeatherMap Current Weather
    when OPENWEATHER_API_KEY is active, with automatic Open-Meteo fallback.
    """
    api_key = getattr(settings, "OPENWEATHER_API_KEY", "")
    provider = "fallback"
    wind_mph = 12
    gust_mph = 18
    rain_in_hr = 0.0
    snow_in_hr = 0.0
    temp_f = 68
    condition_desc = "Clear conditions"

    # 1. Try OpenWeatherMap Current Weather API
    if api_key:
        try:
            resp = requests.get(
                OPENWEATHER_CURRENT_URL,
                params={"lat": lat, "lon": lng, "units": "imperial", "appid": api_key},
                timeout=6,
            )
            if resp.ok:
                data = resp.json()
                wind_data = data.get("wind") or {}
                wind_mph = round(float(wind_data.get("speed") or 0))
                gust_mph = round(float(wind_data.get("gust") or wind_mph))
                rain_1h = float((data.get("rain") or {}).get("1h") or 0.0)
                snow_1h = float((data.get("snow") or {}).get("1h") or 0.0)
                rain_in_hr = round(rain_1h / 25.4, 2)
                snow_in_hr = round(snow_1h / 25.4, 2)
                temp_f = round(float((data.get("main") or {}).get("temp") or 68))
                weather_list = data.get("weather") or [{}]
                condition_desc = (weather_list[0].get("description") or "Active").title()
                if data.get("name"):
                    label = data["name"]
                provider = "openweathermap-live"
            else:
                logger.warning("OpenWeatherMap current HTTP %s", resp.status_code)
        except requests.RequestException as exc:
            logger.warning("OpenWeatherMap current failed: %s", exc)

    # 2. Fallback to Open-Meteo Current Weather if OWM key is inactive/missing
    if provider == "fallback":
        try:
            resp = requests.get(
                OPEN_METEO_URL,
                params={
                    "latitude": lat,
                    "longitude": lng,
                    "current": "temperature_2m,rain,snowfall,wind_speed_10m,wind_gusts_10m",
                    "wind_speed_unit": "mph",
                    "precipitation_unit": "inch",
                    "temperature_unit": "fahrenheit",
                },
                timeout=6,
            )
            if resp.ok:
                cur = resp.json().get("current") or {}
                units = resp.json().get("current_units") or {}
                wind_mph = round(float(cur.get("wind_speed_10m") or 10))
                gust_mph = round(float(cur.get("wind_gusts_10m") or wind_mph))
                rain_in_hr = round(float(cur.get("rain") or 0), 2)
                raw_snow = float(cur.get("snowfall") or 0)
                snow_in_hr = round(
                    raw_snow / 2.54 if "cm" in (units.get("snowfall") or "cm").lower() else raw_snow,
                    2,
                )
                temp_f = round(float(cur.get("temperature_2m") or 68))
                condition_desc = "Live Open-Meteo telemetry"
                provider = "open-meteo-live"
        except requests.RequestException as exc:
            logger.warning("Open-Meteo current fallback failed: %s", exc)

    wind_risk = evaluate_checkpoint_risk(wind_mph, 0, 0, 42000)["riskLevel"]
    rain_risk = evaluate_checkpoint_risk(0, rain_in_hr, 0, 42000)["riskLevel"]
    snow_risk = evaluate_checkpoint_risk(0, 0, snow_in_hr, 42000)["riskLevel"]
    temp_risk = "High" if temp_f <= 32 else "Low"

    return {
        "location": label,
        "provider": provider,
        "metrics": [
            {
                "id": "wind",
                "label": "Corridor Wind Speed",
                "value": f"{wind_mph} mph",
                "sublabel": f"Gusts up to {gust_mph} mph • {label}",
                "riskLevel": wind_risk,
            },
            {
                "id": "rain",
                "label": "Rainfall Intensity",
                "value": f"{rain_in_hr:.2f} in/hr",
                "sublabel": condition_desc,
                "riskLevel": rain_risk,
            },
            {
                "id": "snow",
                "label": "Snowfall Rate",
                "value": f"{snow_in_hr:.1f} in/hr",
                "sublabel": "Surface traction monitor",
                "riskLevel": snow_risk,
            },
            {
                "id": "temp",
                "label": "Corridor Temperature",
                "value": f"{temp_f} °F",
                "sublabel": "Freezing risk watch" if temp_f <= 32 else "Above freezing surface",
                "riskLevel": temp_risk,
            },
        ],
    }
