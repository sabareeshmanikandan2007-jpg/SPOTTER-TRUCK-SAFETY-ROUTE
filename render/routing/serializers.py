from rest_framework import serializers


class AnalyzeRouteRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=160)
    destination = serializers.CharField(max_length=160)
    originCoords = serializers.ListField(
        child=serializers.FloatField(),
        min_length=2,
        max_length=2,
        required=False,
    )
    destinationCoords = serializers.ListField(
        child=serializers.FloatField(),
        min_length=2,
        max_length=2,
        required=False,
    )
    departureDate = serializers.CharField(max_length=20, required=False, default="2026-12-18")
    departureTime = serializers.CharField(max_length=10, required=False, default="08:30")
    loadWeight = serializers.IntegerField(min_value=1000, max_value=120000, default=42000)
    samplingInterval = serializers.ChoiceField(choices=[10, 25, 50], default=25)

    def validate(self, attrs):
        if (
            not attrs.get("originCoords")
            and attrs["origin"].strip().lower() == attrs["destination"].strip().lower()
        ):
            raise serializers.ValidationError(
                {"destination": "Destination must be different from origin."}
            )
        return attrs
