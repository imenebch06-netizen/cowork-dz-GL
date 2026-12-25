"""Routes de l'API salles."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    EquipementViewSet,
    ImageSalleDetailView,
    ImageSalleListCreateView,
    ImageSalleUploadView,
    SalleViewSet,
)

router = DefaultRouter()
router.register("salles", SalleViewSet, basename="salle")
router.register("equipements", EquipementViewSet, basename="equipement")

urlpatterns = router.urls + [
    path(
        "salles/<uuid:salle_id>/images/",
        ImageSalleListCreateView.as_view(),
        name="salle-images-list",
    ),
    path(
        "salles/<uuid:salle_id>/images/upload/",
        ImageSalleUploadView.as_view(),
        name="salle-images-upload",
    ),
    path(
        "salles/<uuid:salle_id>/images/<uuid:pk>/",
        ImageSalleDetailView.as_view(),
        name="salle-images-detail",
    ),
]
