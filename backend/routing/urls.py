from django.urls import path
from .views import (
    AnalyzeRoutesView,
    HealthCheckView,
    TripDetailView,
    TripHistoryListView,
)

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="api-health"),
    path("routes/analyze/", AnalyzeRoutesView.as_view(), name="analyze-routes"),
    path("trips/", TripHistoryListView.as_view(), name="trip-history"),
    path("trips/<str:trip_code>/", TripDetailView.as_view(), name="trip-detail"),
]
