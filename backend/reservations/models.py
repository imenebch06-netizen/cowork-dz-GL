"""Modèles du module réservations : réservation de salles et statuts."""

import uuid

from django.conf import settings
from django.contrib.postgres.constraints import ExclusionConstraint
from django.contrib.postgres.fields import DateTimeRangeField, RangeOperators
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Func, Q, Value


class StatutReservation(models.TextChoices):
    """Statuts du cycle de vie d'une réservation (DOC-04)."""

    A_VENIR = "A_VENIR", "À venir"
    EN_COURS = "EN_COURS", "En cours"
    TERMINEE = "TERMINEE", "Terminée"
    ANNULEE = "ANNULEE", "Annulée"


class Reservation(models.Model):
    """Réservation d'une salle par un étudiant sur une plage horaire [début, fin)."""

    STATUTS_ACTIFS = (StatutReservation.A_VENIR, StatutReservation.EN_COURS)

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reservations",
        db_index=True,
    )
    salle = models.ForeignKey(
        "salles.Salle",
        on_delete=models.CASCADE,
        related_name="reservations",
        db_index=True,
    )
    debut = models.DateTimeField("début")
    fin = models.DateTimeField("fin")
    statut = models.CharField(
        max_length=20,
        choices=StatutReservation.choices,
        default=StatutReservation.A_VENIR,
        db_index=True,
    )
    tarif_base = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    montant_reduction = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    tarif_final = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    tarif_ferie_applique = models.BooleanField(default=False)
    cree_le = models.DateTimeField(auto_now_add=True)
    modifie_le = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "réservation"
        verbose_name_plural = "réservations"
        db_table = "reservations"
        ordering = ["-debut"]
        constraints = [
            models.CheckConstraint(
                condition=Q(fin__gt=F("debut")),
                name="reservation_fin_apres_debut",
            ),
            # Anti-chevauchement atomique : PostgreSQL garantit qu'aucune
            # transaction ne peut insérer deux réservations actives qui se
            # croisent pour une même salle (btree_gist requis pour UUID =).
            ExclusionConstraint(
                name="reservation_no_overlap_active",
                expressions=[
                    ("salle", RangeOperators.EQUAL),
                    (
                        Func(
                            F("debut"),
                            F("fin"),
                            Value("[)"),
                            function="tstzrange",
                            output_field=DateTimeRangeField(),
                        ),
                        RangeOperators.OVERLAPS,
                    ),
                ],
                condition=Q(statut__in=["A_VENIR", "EN_COURS"]),
                violation_error_message=(
                    "Cette salle est déjà réservée sur ce créneau."
                ),
            ),
        ]

    def __str__(self):
        return f"Réservation {self.id} ({self.get_statut_display()})"

    @property
    def est_active(self):
        """Indique si la réservation occupe encore la salle (quota / conflit)."""
        return self.statut in self.STATUTS_ACTIFS

    @property
    def duree_minutes(self):
        """Durée du créneau en minutes."""
        if self.debut is None or self.fin is None or self.fin <= self.debut:
            return 0
        return int((self.fin - self.debut).total_seconds() // 60)

    def clean(self):
        """Valide la plage horaire au niveau du formulaire/admin."""
        super().clean()
        if self.debut is not None and self.fin is not None:
            if self.fin <= self.debut:
                raise ValidationError({"fin": "La fin doit être postérieure au début."})
