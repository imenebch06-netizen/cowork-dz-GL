"""Modèles du module salles : salles de coworking et équipements."""

import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Equipement(models.Model):
    """Équipement disponible dans une ou plusieurs salles."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nom = models.CharField(max_length=80, unique=True)

    class Meta:
        verbose_name = "équipement"
        verbose_name_plural = "équipements"
        db_table = "equipements"
        ordering = ["nom"]

    def __str__(self):
        return self.nom


class Salle(models.Model):
    """Salle de coworking proposée par un gestionnaire."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    proprietaire = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="salles",
        db_index=True,
    )
    nom = models.CharField(max_length=120)
    capacite = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    tarif_horaire = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    description = models.TextField(blank=True, default="")
    fermee_jours_feries = models.BooleanField(default=True)
    est_active = models.BooleanField(default=True, db_index=True)
    equipements = models.ManyToManyField(
        Equipement,
        related_name="salles",
        blank=True,
    )
    cree_le = models.DateTimeField(auto_now_add=True)
    modifie_le = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "salle"
        verbose_name_plural = "salles"
        db_table = "salles"
        ordering = ["nom"]
        indexes = [
            models.Index(fields=["capacite"], name="idx_salle_capacite"),
            models.Index(
                fields=["est_active", "capacite"], name="idx_salle_active_cap"
            ),
        ]

    def __str__(self):
        return self.nom

    def appartient_a(self, utilisateur) -> bool:
        """Indique si l'utilisateur donné est le propriétaire de la salle."""
        utilisateur_id = getattr(utilisateur, "id", None)
        if utilisateur_id is None or self.proprietaire_id is None:
            return False
        return utilisateur_id == self.proprietaire_id
