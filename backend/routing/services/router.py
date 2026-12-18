import logging
import math
import requests

logger = logging.getLogger(__name__)

OSRM_BASE_URL = "https://router.project-osrm.org/route/v1/driving"
EARTH_RADIUS_MILES = 3958.8


def haversine_miles(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    lat1_r, lng1_r = math.radians(lat1), math.radians(lng1)
    lat2_r, lng2_r = math.radians(lat2), math.radians(lng2)
    dlat = lat2_r - lat1_r
    dlng = lng2_r - lng1_r
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlng / 2) ** 2
    )
    return EARTH_RADIUS_MILES * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _downsample_coords(coords_lat_lng: list, max_points: int = 160) -> list:
    if len(coords_lat_lng) <= max_points:
        return coords_lat_lng
    step = (len(coords_lat_lng) - 1) / (max_points - 1)
    sampled = [coords_lat_lng[round(i * step)] for i in range(max_points - 1)]
    sampled.append(coords_lat_lng[-1])
    return sampled


def _extract_corridor_name(osrm_route: dict, default_name: str) -> str:
    refs = []
    for leg in osrm_route.get("legs") or []:
        for step in leg.get("steps") or []:
            ref = (step.get("ref") or "").split(";")[0].strip()
            if ref and ref not in refs:
                refs.append(ref)
                if len(refs) >= 3:
                    break
        if len(refs) >= 3:
            break
    if refs:
        return "via " + " / ".join(refs)
    return default_name


def _parse_osrm_route(osrm_route: dict, default_name: str) -> dict:
    # OSRM GeoJSON returns [lng, lat]; Leaflet expects [lat, lng]
    raw_coords = osrm_route.get("geometry", {}).get("coordinates") or []
    lat_lng_coords = [[round(pt[1], 5), round(pt[0], 5)] for pt in raw_coords]
    polyline = _downsample_coords(lat_lng_coords, max_points=320)
    distance_miles = max(1, round(float(osrm_route.get("distance", 0)) / 1609.344))
    # Commercial truck cruise adjustment (+8% over passenger car OSRM ETA)
    estimated_hours = round((float(osrm_route.get("duration", 0)) / 3600.0) * 1.08, 2)
    return {
        "polyline": polyline,
        "distanceMiles": distance_miles,
        "estimatedHours": max(0.5, estimated_hours),
        "corridorName": _extract_corridor_name(osrm_route, default_name),
        "provider": "osrm-live",
    }


def _query_osrm(waypoints: list, alternatives: int = 3) -> list:
    coord_str = ";".join(f"{lng},{lat}" for lat, lng in waypoints)
    try:
        resp = requests.get(
            f"{OSRM_BASE_URL}/{coord_str}",
            params={
                "alternatives": str(alternatives) if alternatives > 1 else "false",
                "overview": "full",
                "geometries": "geojson",
                "steps": "true",
            },
            timeout=10,
        )
        if resp.ok:
            data = resp.json()
            if data.get("code") == "Ok":
                return data.get("routes") or []
    except requests.RequestException as exc:
        logger.warning("OSRM routing request failed: %s", exc)
    return []


def _route_signature(route_dict: dict) -> tuple:
    poly = route_dict["polyline"]
    mid = poly[len(poly) // 2] if poly else [0, 0]
    return (round(route_dict["distanceMiles"], -1), round(mid[0], 1), round(mid[1], 1))


def _build_geometric_fallback(origin: dict, destination: dict, offset_ratio: float, label: str) -> dict:
    lat1, lng1 = origin["lat"], origin["lng"]
    lat2, lng2 = destination["lat"], destination["lng"]
    dlat, dlng = lat2 - lat1, lng2 - lng1
    length = math.hypot(dlat, dlng) or 1.0
    perp_lat, perp_lng = -dlng / length, dlat / length

    points = []
    segments = 32
    for i in range(segments + 1):
        t = i / segments
        arc = math.sin(math.pi * t) * offset_ratio * length
        points.append([round(lat1 + dlat * t + perp_lat * arc, 5), round(lng1 + dlng * t + perp_lng * arc, 5)])

    total_miles = 0.0
    for i in range(1, len(points)):
        total_miles += haversine_miles(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1])
    distance_miles = max(25, round(total_miles * 1.12))
    speed = 61.0 if abs(offset_ratio) < 0.05 else 59.0
    return {
        "polyline": points,
        "distanceMiles": distance_miles,
        "estimatedHours": round(distance_miles / speed, 2),
        "corridorName": label,
        "provider": "geometric-fallback",
    }


def fetch_three_road_routes(origin: dict, destination: dict) -> list:
    """
    Returns exactly 3 distinct road route candidates using OSRM Driving API,
    supplementing with north/south via-waypoints if OSRM returns fewer than 3 alternatives.
    """
    o_pt = (origin["lat"], origin["lng"])
    d_pt = (destination["lat"], destination["lng"])

    candidates = []
    seen_sigs = set()

    primary_raw = _query_osrm([o_pt, d_pt], alternatives=3)
    for idx, raw in enumerate(primary_raw):
        parsed = _parse_osrm_route(raw, f"Primary Corridor {idx + 1}")
        sig = _route_signature(parsed)
        if sig not in seen_sigs:
            seen_sigs.add(sig)
            candidates.append(parsed)

    # If OSRM returned < 3 routes, request perpendicular highway detours
    if len(candidates) < 3:
        dlat = d_pt[0] - o_pt[0]
        dlng = d_pt[1] - o_pt[1]
        length = math.hypot(dlat, dlng) or 1.0
        perp_lat, perp_lng = -dlng / length, dlat / length

        for offset_ratio, label in (
            (0.14, "Northern Highway Detour"),
            (-0.14, "Southern Highway Detour"),
            (0.22, "Extended Bypass Corridor"),
        ):
            if len(candidates) >= 3:
                break
            via_lat = round((o_pt[0] + d_pt[0]) / 2 + perp_lat * offset_ratio * length, 4)
            via_lng = round((o_pt[1] + d_pt[1]) / 2 + perp_lng * offset_ratio * length, 4)
            detour_raw = _query_osrm([o_pt, (via_lat, via_lng), d_pt], alternatives=1)
            if detour_raw:
                parsed = _parse_osrm_route(detour_raw[0], label)
                sig = _route_signature(parsed)
                if sig not in seen_sigs:
                    seen_sigs.add(sig)
                    candidates.append(parsed)

    # Guarantee 3 candidates even if external routing API is offline
    fallback_specs = [
        (0.03, "Direct Corridor (Fallback)"),
        (-0.14, "Weather-Shielded Corridor (Fallback)"),
        (0.19, "Alternate Bypass (Fallback)"),
    ]
    for offset_ratio, label in fallback_specs:
        if len(candidates) >= 3:
            break
        candidates.append(_build_geometric_fallback(origin, destination, offset_ratio, label))

    return candidates[:3]
