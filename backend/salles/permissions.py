"""Permissions DRF pour le module salles."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import ImageSalle


def _est_gestionnaire(user) -> bool:
    """Retourne True si l'utilisateur authentifié est un gestionnaire."""
    if user is None or not user.is_authenticated:
        return False
    methode = getattr(user, "est_gestionnaire", None)
    return callable(methode) and methode() is True


class IsGestionnaire(BasePermission):
    """Autorise uniquement les gestionnaires authentifiés."""

    def has_permission(self, request, view):
        return _est_gestionnaire(request.user)


class IsSalleOwnerOrReadOnly(BasePermission):
    """Lecture publique ; écriture réservée au gestionnaire propriétaire."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return _est_gestionnaire(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return _est_gestionnaire(request.user) and obj.appartient_a(request.user)


class IsImageSalleOwnerOrReadOnly(BasePermission):
    """Lecture publique ; écriture réservée au propriétaire de la salle."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return _est_gestionnaire(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if not _est_gestionnaire(request.user):
            return False
        cible = obj.salle if isinstance(obj, ImageSalle) else obj
        return cible.appartient_a(request.user)
