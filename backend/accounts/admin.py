"""Configuration de l'admin Django pour les utilisateurs DZ-Cowork."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .forms import CustomUserChangeForm, CustomUserCreationForm
from .models import Experience, User


class ExperienceInline(admin.TabularInline):
    """Expériences structurées affichées directement sur la fiche utilisateur."""

    model = Experience
    extra = 0
    fields = ("poste", "entreprise", "date_debut", "date_fin", "description")


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Administration du modèle utilisateur personnalisé."""

    form = CustomUserChangeForm
    add_form = CustomUserCreationForm
    list_display = ("email", "nom", "prenom", "role", "is_staff", "is_active")
    list_filter = ("role", "is_staff", "is_superuser", "is_active")
    search_fields = ("email", "nom", "prenom", "occupation", "etudes")
    ordering = ("email",)
    filter_horizontal = ("groups", "user_permissions")
    inlines = (ExperienceInline,)
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (
            "Informations personnelles",
            {
                "fields": (
                    "nom",
                    "prenom",
                    "occupation",
                    "adresse",
                    "telephone",
                    "age",
                    "etudes",
                )
            },
        ),
        (
            "Rôle et permissions",
            {
                "fields": (
                    "role",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Dates importantes", {"fields": ("last_login", "date_creation")}),
    )
    readonly_fields = ("date_creation",)
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "nom",
                    "prenom",
                    "role",
                    "usable_password",
                    "password1",
                    "password2",
                ),
            },
        ),
    )
