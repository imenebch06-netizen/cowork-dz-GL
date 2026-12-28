"""Modèles du module salles : salles, équipements, images et jours fériés."""

import uuid
from datetime import time
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class CategorieEquipement(models.TextChoices):
    """Catégories disponibles pour les équipements."""

    CONNECTIVITE = "CONNECTIVITE", "Connectivité"
    AUDIOVISUEL = "AUDIOVISUEL", "Audiovisuel"
    CONFORT = "CONFORT", "Confort"
    SERVICES = "SERVICES", "Services"


class SourceJourFerie(models.TextChoices):
    """Origine d'un jour férié importé ou saisi manuellement."""

    NAGER_DATE = "NAGER_DATE", "Nager.Date"
    FICHIER_LOCAL = "FICHIER_LOCAL", "Calendrier local (repli)"
    MANUEL = "MANUEL", "Saisie manuelle"


class TypeSalle(models.TextChoices):
    """Types de salles proposés dans DZ-Cowork."""

    OPEN_SPACE = "OPEN_SPACE", "Open space"
    BOX_REVISION = "BOX_REVISION", "Box de révision"
    SALLE_REUNION = "SALLE_REUNION", "Salle de réunion"
    BUREAU_PRIVE = "BUREAU_PRIVE", "Bureau privé"
    SALLE_CONFERENCE = "SALLE_CONFERENCE", "Salle de conférence"


class Equipement(models.Model):
    """Équipement disponible dans une ou plusieurs salles."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nom = models.CharField(max_length=80, unique=True)
    categorie = models.CharField(
        max_length=20,
        choices=CategorieEquipement.choices,
        default=CategorieEquipement.SERVICES,
        db_index=True,
    )

    class Meta:
        verbose_name = "équipement"
        verbose_name_plural = "équipements"
        db_table = "equipements"
        ordering = ["categorie", "nom"]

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
    type_salle = models.CharField(
        max_length=20,
        choices=TypeSalle.choices,
        default=TypeSalle.SALLE_REUNION,
        db_index=True,
    )
    surface_m2 = models.PositiveIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1)]
    )
    etage = models.CharField(max_length=30, blank=True, default="")
    adresse = models.CharField(max_length=255, blank=True, default="")
    ville = models.CharField(max_length=100, blank=True, default="", db_index=True)
    wilaya = models.CharField(max_length=60, blank=True, default="", db_index=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("-90.000000")),
            MaxValueValidator(Decimal("90.000000")),
        ],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("-180.000000")),
            MaxValueValidator(Decimal("180.000000")),
        ],
    )
    heure_ouverture = models.TimeField(default=time(8, 0))
    heure_fermeture = models.TimeField(default=time(20, 0))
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
            models.Index(fields=["ville", "type_salle"], name="idx_salle_ville_type"),
        ]

    def __str__(self):
        return self.nom

    def appartient_a(self, utilisateur) -> bool:
        """Indique si l'utilisateur donné est le propriétaire de la salle."""
        utilisateur_id = getattr(utilisateur, "id", None)
        if utilisateur_id is None or self.proprietaire_id is None:
            return False
        return utilisateur_id == self.proprietaire_id

    def clean(self):
        """Valide la cohérence des horaires et des coordonnées géographiques."""
        super().clean()

        if (
            self.heure_ouverture is not None
            and self.heure_fermeture is not None
            and self.heure_fermeture <= self.heure_ouverture
        ):
            raise ValidationError(
                {
                    "heure_fermeture": (
                        "L'heure de fermeture doit être postérieure à l'heure "
                        "d'ouverture."
                    )
                }
            )

        if (self.latitude is None) != (self.longitude is None):
            raise ValidationError(
                "La latitude et la longitude doivent être renseignées ensemble."
            )


class ImageSalle(models.Model):
    """Image externe associée à une salle (URL type Cloudinary)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    salle = models.ForeignKey(
        Salle,
        on_delete=models.CASCADE,
        related_name="images",
        db_index=True,
    )
    url = models.URLField(max_length=500)
    legende = models.CharField(max_length=120, blank=True, default="")
    est_principale = models.BooleanField(default=False)
    ordre = models.PositiveSmallIntegerField(default=0)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "image de salle"
        verbose_name_plural = "images de salles"
        db_table = "images_salles"
        ordering = ["-est_principale", "ordre", "cree_le"]
        constraints = [
            models.UniqueConstraint(
                fields=["salle"],
                condition=models.Q(est_principale=True),
                name="uniq_salle_image_principale",
            ),
        ]

    def __str__(self):
        return f"{self.salle.nom} - {self.legende or 'Image'}"


class JourFerie(models.Model):
    """Jour férié algérien importé ou saisi, consultable dans l'administration.

    Le contrat d'interrogation utilisé par les autres modules (Membre B)
    est ``salles.jours_feries.est_ferie(date)`` : il s'appuie sur le cache
    Django, l'API Nager.Date puis le fichier ``jours_feries_dz.json`` et ne
    dépend pas d'une lecture en base. Cette table sert de persistance
    auditable, peuplée par ``python manage.py import_jours_feries``.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    date_ferie = models.DateField(unique=True, db_index=True)
    libelle = models.CharField(max_length=120)
    source = models.CharField(
        max_length=20,
        choices=SourceJourFerie.choices,
        default=SourceJourFerie.FICHIER_LOCAL,
    )
    est_approximatif = models.BooleanField(default=False)
    importe_le = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "jour férié"
        verbose_name_plural = "jours fériés"
        db_table = "jours_feries"
        ordering = ["date_ferie"]

    def __str__(self):
        return f"{self.date_ferie.isoformat()} - {self.libelle}"

    @staticmethod
    def est_ferie(date_cible) -> bool:
        """Applique le contrat ``est_ferie(date)`` exposé aux autres modules."""
        from .jours_feries import est_ferie

        return est_ferie(date_cible)
