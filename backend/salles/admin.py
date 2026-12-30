"""Enregistrement des modèles salles dans l'administration Django."""

from django.contrib import admin

from .models import Equipement, JourFerie, Salle


@admin.register(Equipement)
class EquipementAdmin(admin.ModelAdmin):
    list_display = ("id", "nom")
    list_filter = ("nom",)
    search_fields = ("nom",)


@admin.register(Salle)
class SalleAdmin(admin.ModelAdmin):
    list_display = (
        "nom",
        "proprietaire",
        "capacite",
        "tarif_horaire",
        "fermee_jours_feries",
        "est_active",
        "cree_le",
    )
    list_filter = ("est_active", "fermee_jours_feries", "proprietaire")
    search_fields = (
        "nom",
        "proprietaire__email",
        "proprietaire__nom",
        "proprietaire__prenom",
        "equipements__nom",
    )
    filter_horizontal = ("equipements",)


@admin.register(JourFerie)
class JourFerieAdmin(admin.ModelAdmin):
    list_display = (
        "date_ferie",
        "libelle",
        "source",
        "est_approximatif",
        "importe_le",
    )
    list_filter = ("source", "est_approximatif")
    search_fields = ("libelle",)
    date_hierarchy = "date_ferie"
    ordering = ("date_ferie",)
