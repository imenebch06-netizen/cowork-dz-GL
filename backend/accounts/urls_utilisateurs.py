"""Routes REST de gestion des utilisateurs et de l'administration."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AdministrationStatsView,
    DemandeGestionnaireViewSet,
    ExperienceViewSet,
    UtilisateurViewSet,
)

router = DefaultRouter()
router.register("utilisateurs", UtilisateurViewSet, basename="utilisateur")
router.register("experiences", ExperienceViewSet, basename="experience")
router.register(
    "demandes-gestionnaire",
    DemandeGestionnaireViewSet,
    basename="demande-gestionnaire",
)

urlpatterns = router.urls + [
    path(
        "administration/statistiques/",
        AdministrationStatsView.as_view(),
        name="administration-statistiques",
    ),
]
