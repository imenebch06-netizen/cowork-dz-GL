"""Routes REST de gestion des utilisateurs."""

from rest_framework.routers import DefaultRouter

from .views import UtilisateurViewSet

router = DefaultRouter()
router.register("utilisateurs", UtilisateurViewSet, basename="utilisateur")

urlpatterns = router.urls
