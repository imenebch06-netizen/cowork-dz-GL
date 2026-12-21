"""Logique métier d'authentification et de gestion des comptes."""

from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

from .models import RoleUtilisateur, User


class InvalidCredentialsError(Exception):
    """Les identifiants fournis ne correspondent à aucun compte actif."""


class UserManagementError(Exception):
    """Base des erreurs métier de gestion des comptes."""


class CannotManageSuperuserError(UserManagementError):
    """Un superutilisateur ne peut être géré que par un superutilisateur."""


class SelfAccountActionError(UserManagementError):
    """Action interdite sur son propre compte."""


class LastSuperuserError(UserManagementError):
    """Action interdite : elle laisserait l'application sans superutilisateur."""


class RelatedDataError(UserManagementError):
    """Suppression refusée : le compte possède encore des données liées."""


def register_user(*, email, password, nom, prenom):
    """Crée un compte étudiant avec un mot de passe haché en Argon2."""
    return User.objects.create_user(
        email=email,
        password=password,
        nom=nom,
        prenom=prenom,
    )


def authenticate_user(*, email, password):
    """Vérifie les identifiants et retourne l'utilisateur actif correspondant."""
    user = authenticate(request=None, username=email, password=password)
    if user is None:
        raise InvalidCredentialsError("Adresse e-mail ou mot de passe incorrect.")
    return user


def issue_tokens_for_user(user):
    """Émet une paire de jetons JWT (access + refresh) pour un utilisateur."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


def create_user_account(*, email, password, nom, prenom, role=None, is_active=True):
    """Crée un compte depuis l'administration (mot de passe haché en Argon2)."""
    return User.objects.create_user(
        email=email,
        password=password,
        nom=nom,
        prenom=prenom,
        role=role or RoleUtilisateur.ETUDIANT,
        is_active=is_active,
    )


def update_user_account(utilisateur, *, acteur, donnees):
    """Met à jour un compte en appliquant les règles de sécurité."""
    donnees = dict(donnees)

    if utilisateur.is_superuser and not acteur.is_superuser:
        raise CannotManageSuperuserError(
            "Seul un superutilisateur peut modifier un superutilisateur."
        )

    if utilisateur.pk == acteur.pk and donnees.get("is_active") is False:
        raise SelfAccountActionError(
            "Vous ne pouvez pas désactiver votre propre compte."
        )

    if utilisateur.is_superuser and donnees.get("is_active") is False:
        autres_superusers = User.objects.filter(
            is_superuser=True, is_active=True
        ).exclude(pk=utilisateur.pk)
        if not autres_superusers.exists():
            raise LastSuperuserError(
                "Le dernier superutilisateur actif ne peut pas être désactivé."
            )

    password = donnees.pop("password", None)
    for champ, valeur in donnees.items():
        setattr(utilisateur, champ, valeur)
    if password:
        utilisateur.set_password(password)
    utilisateur.save()
    return utilisateur


def delete_user_account(utilisateur, *, acteur):
    """Supprime un compte après vérification des protections métier."""
    if utilisateur.pk == acteur.pk:
        raise SelfAccountActionError(
            "Vous ne pouvez pas supprimer votre propre compte."
        )

    if utilisateur.is_superuser:
        if not acteur.is_superuser:
            raise CannotManageSuperuserError(
                "Seul un superutilisateur peut supprimer un superutilisateur."
            )
        autres_superusers = User.objects.filter(
            is_superuser=True, is_active=True
        ).exclude(pk=utilisateur.pk)
        if not autres_superusers.exists():
            raise LastSuperuserError(
                "Le dernier superutilisateur ne peut pas être supprimé."
            )

    if utilisateur.salles.exists():
        raise RelatedDataError(
            "Ce compte possède des salles : désactivez-le au lieu de le supprimer."
        )

    utilisateur.delete()
