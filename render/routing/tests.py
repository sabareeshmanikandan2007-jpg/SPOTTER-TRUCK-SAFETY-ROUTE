from unittest.mock import patch
from django.test import TestCase
from rest_framework.test import APIClient

from .services.risk_engine import (
    evaluate_checkpoint_risk,
    route_recommendation_sort_key,
)


class RiskEngineTests(TestCase):
    def test_wind_thresholds(self):
        self.assertEqual(evaluate_checkpoint_risk(24, 0, 0, 20000)["riskLevel"], "Low")
        self.assertEqual(evaluate_checkpoint_risk(25, 0, 0, 20000)["riskLevel"], "Moderate")
        self.assertEqual(evaluate_checkpoint_risk(34, 0, 0, 20000)["riskLevel"], "Moderate")
        self.assertEqual(evaluate_checkpoint_risk(35, 0, 0, 20000)["riskLevel"], "High")
        self.assertEqual(evaluate_checkpoint_risk(44, 0, 0, 20000)["riskLevel"], "High")
        self.assertEqual(evaluate_checkpoint_risk(45, 0, 0, 20000)["riskLevel"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(54, 0, 0, 20000)["riskLevel"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(55, 0, 0, 20000)["riskLevel"], "No Travel")

    def test_rain_and_snow_thresholds(self):
        self.assertEqual(evaluate_checkpoint_risk(10, 0.09, 0, 20000)["riskLevel"], "Low")
        self.assertEqual(evaluate_checkpoint_risk(10, 0.24, 0, 20000)["riskLevel"], "Moderate")
        self.assertEqual(evaluate_checkpoint_risk(10, 0.25, 0, 20000)["riskLevel"], "High")
        self.assertEqual(evaluate_checkpoint_risk(10, 0.50, 0, 20000)["riskLevel"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(10, 1.01, 0, 20000)["riskLevel"], "No Travel")

        self.assertEqual(evaluate_checkpoint_risk(10, 0, 0.4, 20000)["riskLevel"], "Low")
        self.assertEqual(evaluate_checkpoint_risk(10, 0, 0.9, 20000)["riskLevel"], "Moderate")
        self.assertEqual(evaluate_checkpoint_risk(10, 0, 1.0, 20000)["riskLevel"], "High")
        self.assertEqual(evaluate_checkpoint_risk(10, 0, 2.0, 20000)["riskLevel"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(10, 0, 3.1, 20000)["riskLevel"], "No Travel")

    def test_load_weight_escalation_rules(self):
        self.assertEqual(evaluate_checkpoint_risk(55, 0, 0, 15000)["riskLevel"], "No Travel")
        self.assertEqual(evaluate_checkpoint_risk(48, 0, 0, 30000)["riskLevel"], "Severe")
        self.assertEqual(evaluate_checkpoint_risk(48, 0, 0, 30001)["riskLevel"], "No Travel")
        self.assertEqual(evaluate_checkpoint_risk(38, 0, 0, 40000)["riskLevel"], "High")
        self.assertEqual(evaluate_checkpoint_risk(38, 0, 0, 40001)["riskLevel"], "Severe")

    def test_route_recommendation_priority_order(self):
        routes = [
            {"id": "a", "noTravelMiles": 0, "severeMiles": 25, "highMiles": 0, "avgRiskScore": 20, "estimatedHours": 10},
            {"id": "b", "noTravelMiles": 0, "severeMiles": 0, "highMiles": 30, "avgRiskScore": 15, "estimatedHours": 11},
            {"id": "c", "noTravelMiles": 0, "severeMiles": 0, "highMiles": 10, "avgRiskScore": 22, "estimatedHours": 12},
        ]
        ranked = sorted(routes, key=route_recommendation_sort_key)
        self.assertEqual(ranked[0]["id"], "c")


class AnalyzeRoutesAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health_endpoint(self):
        resp = self.client.get("/api/health/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_validation_rejects_same_origin_and_destination(self):
        resp = self.client.post(
            "/api/routes/analyze/",
            {
                "origin": "Chicago, IL",
                "destination": "Chicago, IL",
                "departureDate": "2026-12-16",
                "departureTime": "08:30",
                "loadWeight": 42000,
                "samplingInterval": 25,
            },
            format="json",
        )
        self.assertEqual(resp.status_code, 400)

    @patch("routing.views.enrich_checkpoints_with_weather")
    @patch("routing.views.fetch_three_road_routes")
    def test_analyze_routes_returns_three_routes_and_saves_trip(self, mock_router, mock_wx):
        mock_router.return_value = [
            {
                "polyline": [[41.8781, -87.6298], [40.8, -95.0], [39.7392, -104.9903]],
                "distanceMiles": 1000,
                "estimatedHours": 15.5,
                "corridorName": "via I-80 W",
                "provider": "osrm-mock",
            },
            {
                "polyline": [[41.8781, -87.6298], [39.1, -94.6], [39.7392, -104.9903]],
                "distanceMiles": 1060,
                "estimatedHours": 17.0,
                "corridorName": "via I-70 W",
                "provider": "osrm-mock",
            },
            {
                "polyline": [[41.8781, -87.6298], [42.5, -96.4], [39.7392, -104.9903]],
                "distanceMiles": 1120,
                "estimatedHours": 18.2,
                "corridorName": "via I-90 W",
                "provider": "osrm-mock",
            },
        ]

        def fake_weather(route_id, checkpoints, load_weight, polyline, total_distance_miles):
            level = "Severe" if route_id == "route-a" else "Low" if route_id == "route-b" else "High"
            score = 72 if route_id == "route-a" else 14 if route_id == "route-b" else 48
            enriched = [
                {
                    **cp,
                    "windSpeed": 48 if route_id == "route-a" else 15,
                    "rainfall": 0.1,
                    "snowfall": 0.0,
                    "temperatureF": 36,
                    "visibilityMiles": 9.5,
                    "riskLevel": level,
                    "riskScore": score,
                    "ruleTrigger": "Wind",
                }
                for cp in checkpoints
            ]
            return enriched, "open-meteo-mock", {"baseUtc": "2026-12-16T08:00:00Z", "segments": []}

        mock_wx.side_effect = fake_weather

        resp = self.client.post(
            "/api/routes/analyze/",
            {
                "origin": "Chicago, IL",
                "destination": "Denver, CO",
                "departureDate": "2026-12-16",
                "departureTime": "08:30",
                "loadWeight": 42000,
                "samplingInterval": 25,
            },
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(len(data["routes"]), 3)
        self.assertEqual(data["recommendedRouteId"], "route-b")

        history_resp = self.client.get("/api/trips/")
        self.assertEqual(history_resp.status_code, 200)
        self.assertEqual(len(history_resp.json()["trips"]), 1)
