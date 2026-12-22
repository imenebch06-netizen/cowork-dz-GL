"""Permissions réutilisables : authentification, rôles RBAC et propriété."""

from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import BasePermission

from .models import RoleUtilisateur


def get_current_user(request):
    """Retourne l'utilisateur authentifié ou lève une erreur HTTP 401."""
    user = getattr(request, "user", None)
    if user is None or not user.is_authenticated:
        raise NotAuthenticated("Authentification requise.")
    return user


def require_role(*roles):
    """Fabrique une permission DRF exigeant l'un des rôles fournis."""
    allowed_roles = {str(role) for role in roles}
    if not allowed_roles:
        raise ValueError("Au moins un rôle doit être précisé.")

    class RoleRequired(BasePermission):
        message = "Votre rôle ne permet pas cette action."

        def has_permission(self, request, view):
            user = getattr(request, "user", None)
            return bool(
                user
                and user.is_authenticated
                and getattr(user, "role", None) in allowed_roles
            )

    RoleRequired.__name__ = "RequireRole_" + "_".join(sorted(allowed_roles))
    return RoleRequired


IsGestionnaire = require_role(RoleUtilisateur.GESTIONNAIRE)


class IsStaff(BasePermission):
    """Réserve l'accès au personnel autorisé (is_staff ou superutilisateur)."""

    message = "Cette action est réservée au personnel d'administration."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return False
        return bool(user.is_staff or user.is_superuser)


class IsAdmin(BasePermission):
    """Réserve l'accès aux administrateurs de la plateforme."""

    message = "Cette action est réservée aux administrateurs."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return False
        return bool(
            user.is_staff
            or user.is_superuser
            or getattr(user, "role", None) == RoleUtilisateur.ADMIN
        )


class IsOwner(BasePermission):
    """Exige que l'utilisateur authentifié soit propriétaire de l'objet.

    Le champ de propriétaire est cherché parmi ``proprietaire``, ``etudiant``
    et ``utilisateur`` (surchargeable via ``view.owner_fields``).
    """

    message = "Vous n'avez pas la permission d'accéder à cette ressource."
    owner_fields = ("proprietaire", "etudiant", "utilisateur")

    def has_object_permission(self, request, view, obj):
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return False
        fields = getattr(view, "owner_fields", None) or self.owner_fields
        return any(getattr(obj, field, None) == user for field in fields)


class IsOwnerOrGestionnaire(IsOwner):
    """Autorise le propriétaire de l'objet ou un gestionnaire."""

    def has_object_permission(self, request, view, obj):
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return False
        if user.est_gestionnaire():
            return True
        return super().has_object_permission(request, view, obj)


class IsGestionnaireOwner(IsOwner):
    """Exige le rôle gestionnaire ET la propriété de l'objet (ex. Salle)."""

    message = "Cette ressource ne vous appartient pas."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        return bool(user and user.is_authenticated and user.est_gestionnaire())
