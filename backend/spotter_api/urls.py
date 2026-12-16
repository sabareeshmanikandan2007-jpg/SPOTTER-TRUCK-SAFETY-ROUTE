from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def root_status(request):
    return JsonResponse(
        {
            "service": "SPOTTER Weather-Aware Truck Routing API",
            "status": "ok",
            "endpoints": {
                "health": "/api/health/",
                "analyzeRoutes": "/api/routes/analyze/",
                "trips": "/api/trips/",
            },
        }
    )


urlpatterns = [
    path("", root_status, name="root-status"),
    path("admin/", admin.site.urls),
    path("api/", include("routing.urls")),
]
