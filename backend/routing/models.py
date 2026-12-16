from django.db import models


class TripAnalysis(models.Model):
    """Persists analyzed truck route requests and summary outcomes for Trip History."""

    trip_code = models.CharField(max_length=24, unique=True)
    origin = models.CharField(max_length=160)
    destination = models.CharField(max_length=160)
    departure_date = models.CharField(max_length=20)
    departure_time = models.CharField(max_length=10)
    load_weight = models.PositiveIntegerField()
    sampling_interval = models.PositiveIntegerField(default=25)
    selected_route_id = models.CharField(max_length=32)
    selected_route_title = models.CharField(max_length=120)
    weather_risk = models.CharField(max_length=24)
    risk_score = models.PositiveIntegerField()
    duration_formatted = models.CharField(max_length=32)
    distance_miles = models.PositiveIntegerField()
    analysis_payload = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.trip_code}: {self.origin} -> {self.destination}"
