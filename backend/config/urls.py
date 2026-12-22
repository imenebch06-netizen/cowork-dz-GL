"""Routage principal de l'API DZ-Cowork."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Indique que l'API est disponible (utile contre le cold start Render)."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Santé"],
        summary="Vérifier la disponibilité de l'API",
        responses={200: OpenApiTypes.OBJECT},
    )
    def get(self, request):
        """Retourne un statut simple."""
        return Response({"status": "ok"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthCheckView.as_view(), name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("accounts.urls_utilisateurs")),
    path("api/", include("salles.urls")),
    path("api/", include("reservations.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path("redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
