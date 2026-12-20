"""Formulaires d'administration pour le modèle utilisateur personnalisé."""

from django.contrib.auth.forms import AdminUserCreationForm, UserChangeForm

from .models import User


class CustomUserCreationForm(AdminUserCreationForm):
    """Formulaire de création d'utilisateur dans l'admin Django."""

    class Meta(AdminUserCreationForm.Meta):
        model = User
        fields = ("email", "nom", "prenom", "role")


class CustomUserChangeForm(UserChangeForm):
    """Formulaire de modification d'utilisateur dans l'admin Django."""

    class Meta(UserChangeForm.Meta):
        model = User
        fields = "__all__"
