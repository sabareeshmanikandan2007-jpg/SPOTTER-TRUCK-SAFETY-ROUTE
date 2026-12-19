from django.urls import path
from .views import (
    AnalyzeRoutesView,
    HealthCheckView,
    TripDetailView,
    TripHistoryListView,
    WeatherOverviewView,
    WeatherRadarTileView,
)

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="api-health"),
    path("routes/analyze/", AnalyzeRoutesView.as_view(), name="analyze-routes"),
    path("trips/", TripHistoryListView.as_view(), name="trip-history"),
    path("trips/<str:trip_code>/", TripDetailView.as_view(), name="trip-detail"),
    path("weather/overview/", WeatherOverviewView.as_view(), name="weather-overview"),
    path(
        "weather/radar/<str:layer>/<int:z>/<int:x>/<int:y>.png",
        WeatherRadarTileView.as_view(),
        name="weather-radar-tile",
    ),
]
