SEVERITY_ORDER = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5,
}

BAND_RANGES = {
    "Low": (8, 21),
    "Moderate": (24, 41),
    "High": (44, 64),
    "Severe": (67, 84),
    "No Travel": (86, 98),
}


def classify_wind_risk(wind_mph: float) -> str:
    if wind_mph >= 55:
        return "No Travel"
    if wind_mph >= 45:
        return "Severe"
    if wind_mph >= 35:
        return "High"
    if wind_mph >= 25:
        return "Moderate"
    return "Low"


def classify_rain_risk(rain_in_per_hr: float) -> str:
    if rain_in_per_hr > 1.0:
        return "No Travel"
    if rain_in_per_hr >= 0.5:
        return "Severe"
    if rain_in_per_hr >= 0.25:
        return "High"
    if rain_in_per_hr >= 0.1:
        return "Moderate"
    return "Low"


def classify_snow_risk(snow_in_per_hr: float) -> str:
    if snow_in_per_hr > 3.0:
        return "No Travel"
    if snow_in_per_hr >= 2.0:
        return "Severe"
    if snow_in_per_hr >= 1.0:
        return "High"
    if snow_in_per_hr >= 0.5:
        return "Moderate"
    return "Low"


def apply_load_weight_rules(wind_mph: float, load_weight_lbs: float, weather_level: str) -> str:
    """
    Applies exact load rules from the specification:
    - >=55 mph -> No Travel for any load
    - 45-54 mph + >30,000 lb -> No Travel
    - 35-44 mph + >40,000 lb -> Severe (unless already No Travel)
    """
    weight = float(load_weight_lbs or 0)
    if wind_mph >= 55:
        return "No Travel"
    if 45 <= wind_mph < 55 and weight > 30000:
        return "No Travel"
    if 35 <= wind_mph < 45 and weight > 40000:
        if SEVERITY_ORDER.get(weather_level, 1) < SEVERITY_ORDER["Severe"]:
            return "Severe"
    return weather_level


def evaluate_checkpoint_risk(
    wind_speed: float,
    rainfall: float,
    snowfall: float,
    load_weight: float,
) -> dict:
    wind_level = classify_wind_risk(wind_speed)
    rain_level = classify_rain_risk(rainfall)
    snow_level = classify_snow_risk(snowfall)

    weather_level = max(
        (wind_level, rain_level, snow_level),
        key=lambda lvl: SEVERITY_ORDER[lvl],
    )
    final_level = apply_load_weight_rules(wind_speed, load_weight, weather_level)

    sub_ratio = max(
        min(1.0, wind_speed / 60.0),
        min(1.0, rainfall / 1.1),
        min(1.0, snowfall / 3.2),
    )
    low_b, high_b = BAND_RANGES[final_level]
    risk_score = round(low_b + (high_b - low_b) * sub_ratio)

    if final_level != weather_level:
        trigger = "Load + Wind Rule"
    elif wind_level == weather_level and wind_level != "Low":
        trigger = "Wind"
    elif rain_level == weather_level and rain_level != "Low":
        trigger = "Rain"
    elif snow_level == weather_level and snow_level != "Low":
        trigger = "Snow"
    else:
        trigger = "Nominal"

    return {
        "riskLevel": final_level,
        "riskScore": risk_score,
        "ruleTrigger": trigger,
    }


def classify_risk_score(score: float) -> str:
    if score >= 85:
        return "No Travel"
    if score >= 65:
        return "Severe"
    if score >= 42:
        return "High"
    if score >= 22:
        return "Moderate"
    return "Low"


def route_recommendation_sort_key(route: dict) -> tuple:
    """
    Route Recommendation Priority:
    1. Fewest No Travel / Severe miles
    2. Fewest High miles
    3. Lowest average risk
    4. Shortest travel time
    """
    return (
        route.get("noTravelMiles", 0),
        route.get("severeMiles", 0),
        route.get("highMiles", 0),
        route.get("avgRiskScore", 0),
        route.get("estimatedHours", 0.0),
    )
