"""Logique métier d'authentification et de gestion des comptes."""

from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User


class InvalidCredentialsError(Exception):
    """Les identifiants fournis ne correspondent à aucun compte actif."""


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
