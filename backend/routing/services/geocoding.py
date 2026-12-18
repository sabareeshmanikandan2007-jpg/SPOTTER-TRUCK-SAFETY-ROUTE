import logging
import requests

logger = logging.getLogger(__name__)

# Fast in-memory catalog for primary North American & Indian freight hubs
FREIGHT_HUBS = [
    {"name": "Chicago, IL", "hub": "Midwest Intermodal Terminal", "lat": 41.8781, "lng": -87.6298},
    {"name": "Denver, CO", "hub": "Front Range Logistics Park", "lat": 39.7392, "lng": -104.9903},
    {"name": "Dallas, TX", "hub": "DFW Freight Distribution Center", "lat": 32.7767, "lng": -96.7970},
    {"name": "Atlanta, GA", "hub": "Southeast Rail & Freight Hub", "lat": 33.7490, "lng": -84.3880},
    {"name": "Seattle, WA", "hub": "Port of Seattle Drayage Yard", "lat": 47.6062, "lng": -122.3321},
    {"name": "Salt Lake City, UT", "hub": "Wasatch Freight Gateway", "lat": 40.7608, "lng": -111.8910},
    {"name": "Kansas City, MO", "hub": "Heartland Logistics Corridor", "lat": 39.0997, "lng": -94.5786},
    {"name": "Omaha, NE", "hub": "Great Plains Carrier Terminal", "lat": 41.2565, "lng": -95.9345},
    {"name": "Minneapolis, MN", "hub": "Twin Cities Northbound Hub", "lat": 44.9778, "lng": -93.2650},
    {"name": "Phoenix, AZ", "hub": "Southwest Dry-Van Terminal", "lat": 33.4484, "lng": -112.0740},
    {"name": "Los Angeles, CA", "hub": "Inland Empire / LA Port Yard", "lat": 34.0522, "lng": -118.2437},
    {"name": "Memphis, TN", "hub": "Mid-South Freight Superhub", "lat": 35.1495, "lng": -90.0490},
    {"name": "Detroit, MI", "hub": "Great Lakes Cross-Border Yard", "lat": 42.3314, "lng": -83.0458},
    {"name": "Buffalo, NY", "hub": "Lake Erie Snowbelt Terminal", "lat": 42.8864, "lng": -78.8784},
    {"name": "Newark, NJ", "hub": "Port Newark Freight Terminal", "lat": 40.7357, "lng": -74.1724},
    {"name": "Houston, TX", "hub": "Gulf Coast Tanker & Freight Hub", "lat": 29.7604, "lng": -95.3698},
    {"name": "Cheyenne, WY", "hub": "High Plains Wind Corridor Yard", "lat": 41.1400, "lng": -104.8202},
    {"name": "Albuquerque, NM", "hub": "Rio Grande I-40 Relay Station", "lat": 35.0844, "lng": -106.6504},
    # Indian Freight Corridors
    {"name": "Coimbatore, TN", "hub": "Coimbatore Industrial Freight Hub", "lat": 11.0168, "lng": 76.9558},
    {"name": "Bengaluru, KA", "hub": "Bengaluru Logistics Park", "lat": 12.9716, "lng": 77.5946, "aliases": ["bangalore"]},
    {"name": "Chennai, TN", "hub": "Chennai Port & NH48 Terminal", "lat": 13.0827, "lng": 80.2707},
    {"name": "Hyderabad, TS", "hub": "Hyderabad ICD Freight Hub", "lat": 17.3850, "lng": 78.4867},
    {"name": "Mumbai, MH", "hub": "JNPT / Mumbai Freight Gateway", "lat": 19.0760, "lng": 72.8777},
    {"name": "Pune, MH", "hub": "Pune Chakan Auto Freight Corridor", "lat": 18.5204, "lng": 73.8567},
    {"name": "Kochi, KL", "hub": "Vallarpadam Port Terminal", "lat": 9.9312, "lng": 76.2673},
    {"name": "Salem, TN", "hub": "Salem NH44 Junction", "lat": 11.6643, "lng": 78.1460},
    {"name": "Madurai, TN", "hub": "Madurai Southern Freight Hub", "lat": 9.9252, "lng": 78.1198},
    {"name": "Delhi, DL", "hub": "NCR Tughlakabad Freight Hub", "lat": 28.7041, "lng": 77.1025},
]


class GeocodingError(Exception):
    pass


def _match_known_hub(query: str):
    q = query.strip().lower()
    city_only = q.split(",")[0].strip()
    for hub in FREIGHT_HUBS:
        hub_city = hub["name"].split(",")[0].lower()
        aliases = [a.lower() for a in hub.get("aliases", [])]
        if (
            hub["name"].lower() == q
            or hub_city == city_only
            or city_only in aliases
            or q in aliases
        ):
            return {
                "name": hub["name"],
                "hub": hub["hub"],
                "lat": hub["lat"],
                "lng": hub["lng"],
                "provider": "hub-catalog",
            }
    return None


def geocode_location(query: str) -> dict:
    """
    Resolves a city/address string into {name, hub, lat, lng, provider}
    using hub catalog, Open-Meteo Geocoding (ranked by population), and OSM Nominatim.
    """
    cleaned = (query or "").strip()
    if not cleaned:
        raise GeocodingError("Location query cannot be empty.")

    cached = _match_known_hub(cleaned)
    if cached:
        return cached

    # 1. Open-Meteo Geocoding API (rank by highest population so major cities win)
    city_part = cleaned.split(",")[0].strip()
    try:
        resp = requests.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": city_part, "count": 8, "language": "en", "format": "json"},
            timeout=6,
        )
        if resp.ok:
            results = resp.json().get("results") or []
            if results:
                results.sort(key=lambda r: r.get("population") or 0, reverse=True)
                chosen = results[0]
                admin = chosen.get("admin1") or chosen.get("country_code") or ""
                display_name = f"{chosen['name']}, {admin}" if admin else chosen["name"]
                return {
                    "name": cleaned if "," in cleaned else display_name,
                    "hub": f"{chosen['name']} Freight Corridor",
                    "lat": round(float(chosen["latitude"]), 4),
                    "lng": round(float(chosen["longitude"]), 4),
                    "provider": "open-meteo-geocoding",
                }
    except requests.RequestException as exc:
        logger.warning("Open-Meteo geocoding failed for %s: %s", cleaned, exc)

    # 2. OpenStreetMap Nominatim fallback
    try:
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": cleaned, "format": "json", "limit": 1},
            headers={"User-Agent": "SpotterTruckRouting/1.0"},
            timeout=6,
        )
        if resp.ok:
            items = resp.json()
            if items:
                item = items[0]
                return {
                    "name": cleaned,
                    "hub": item.get("display_name", cleaned).split(",")[0] + " Freight Hub",
                    "lat": round(float(item["lat"]), 4),
                    "lng": round(float(item["lon"]), 4),
                    "provider": "nominatim",
                }
    except requests.RequestException as exc:
        logger.warning("Nominatim geocoding failed for %s: %s", cleaned, exc)

    raise GeocodingError(f"Could not geocode location '{cleaned}'. Try a city name like 'Coimbatore' or 'Chicago, IL'.")
