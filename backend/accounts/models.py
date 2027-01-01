"""Modèles du module comptes : utilisateur et rôles DZ-Cowork."""

import uuid

from django.conf import settings
from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.db import models


class RoleUtilisateur(models.TextChoices):
    """Rôles fonctionnels disponibles pour les utilisateurs."""

    ETUDIANT = "ETUDIANT", "Étudiant"
    GESTIONNAIRE = "GESTIONNAIRE", "Gestionnaire"
    ADMIN = "ADMIN", "Administrateur"


class StatutDemande(models.TextChoices):
    """États d'une demande pour devenir gestionnaire."""

    EN_ATTENTE = "EN_ATTENTE", "En attente"
    APPROUVEE = "APPROUVEE", "Approuvée"
    REFUSEE = "REFUSEE", "Refusée"


class UserManager(BaseUserManager):
    """Gestionnaire d'utilisateurs identifiés par leur adresse e-mail."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("L'adresse e-mail est obligatoire.")
        email = self.normalize_email(email).strip().lower()
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        """Crée un utilisateur standard (étudiant par défaut)."""
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        extra_fields.setdefault("role", RoleUtilisateur.ETUDIANT)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        """Crée un superutilisateur gestionnaire autorisé dans l'admin."""
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", RoleUtilisateur.GESTIONNAIRE)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Un superutilisateur doit avoir is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Un superutilisateur doit avoir is_superuser=True.")

        return self._create_user(email, password, **extra_fields)

    def get_by_natural_key(self, email):
        """Retrouve un utilisateur par e-mail, sans tenir compte de la casse."""
        return self.get(email=email.strip().lower())


class User(AbstractBaseUser, PermissionsMixin):
    """Utilisateur de DZ-Cowork (étudiant ou gestionnaire)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField("adresse e-mail", unique=True)
    nom = models.CharField(max_length=150)
    prenom = models.CharField(max_length=150)
    role = models.CharField(
        max_length=20,
        choices=RoleUtilisateur.choices,
        default=RoleUtilisateur.ETUDIANT,
        db_index=True,
    )
    occupation = models.CharField(
        "occupation",
        max_length=150,
        blank=True,
        default="",
    )
    adresse = models.CharField(
        "adresse",
        max_length=255,
        blank=True,
        default="",
    )
    telephone = models.CharField(
        "téléphone",
        max_length=30,
        blank=True,
        default="",
    )
    age = models.PositiveSmallIntegerField(
        "âge",
        null=True,
        blank=True,
    )
    etudes = models.CharField(
        "études",
        max_length=255,
        blank=True,
        default="",
        help_text="Établissement ou domaine d'études.",
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["nom", "prenom"]

    class Meta:
        verbose_name = "utilisateur"
        verbose_name_plural = "utilisateurs"
        ordering = ("email",)

    def __str__(self):
        return self.email

    def est_gestionnaire(self):
        """Indique si l'utilisateur possède le rôle gestionnaire."""
        return self.role == RoleUtilisateur.GESTIONNAIRE

    def est_admin(self):
        """Indique si l'utilisateur possède le rôle administrateur."""
        return self.role == RoleUtilisateur.ADMIN

    def est_email_universitaire(self):
        """Indique si l'adresse e-mail provient d'un domaine universitaire."""
        domaine = (self.email or "").strip().lower().rsplit("@", 1)[-1]
        return domaine.endswith((".edu", ".edu.dz", ".ac.dz")) or domaine.startswith(
            "univ-"
        )

    def get_full_name(self):
        """Retourne le prénom suivi du nom."""
        return f"{self.prenom} {self.nom}".strip()

    def get_short_name(self):
        """Retourne le prénom de l'utilisateur."""
        return self.prenom


class DemandeGestionnaire(models.Model):
    """Demande d'un utilisateur pour obtenir le rôle gestionnaire.

    Elle est instruite par un administrateur après examen du registre de
    commerce fourni.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="demandes_gestionnaire",
        db_index=True,
    )
    registre_commerce = models.URLField(
        "registre de commerce",
        max_length=500,
        help_text=(
            "URL externe du justificatif (PDF, PNG, JPEG ou WEBP, 5 Mo maximum)."
        ),
    )
    statut = models.CharField(
        max_length=20,
        choices=StatutDemande.choices,
        default=StatutDemande.EN_ATTENTE,
        db_index=True,
    )
    motif_refus = models.TextField(blank=True, default="")
    date_demande = models.DateTimeField(auto_now_add=True)
    date_traitement = models.DateTimeField(null=True, blank=True)
    traite_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="demandes_gestionnaire_traitees",
    )

    class Meta:
        verbose_name = "demande de gestionnaire"
        verbose_name_plural = "demandes de gestionnaire"
        db_table = "demandes_gestionnaire"
        ordering = ["-date_demande"]
        constraints = [
            models.UniqueConstraint(
                fields=["utilisateur"],
                condition=models.Q(statut=StatutDemande.EN_ATTENTE),
                name="uniq_demande_gestionnaire_en_attente",
            ),
        ]

    def __str__(self):
        return f"{self.utilisateur.email} - {self.get_statut_display()}"


class Experience(models.Model):
    """Expérience professionnelle ou stage rattaché à un utilisateur."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="experiences",
        db_index=True,
    )
    poste = models.CharField("poste", max_length=150)
    entreprise = models.CharField("entreprise", max_length=150)
    date_debut = models.DateField("date de début")
    date_fin = models.DateField(
        "date de fin",
        null=True,
        blank=True,
        help_text="Laisser vide si l'expérience est en cours.",
    )
    description = models.TextField("description", blank=True, default="")
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "expérience"
        verbose_name_plural = "expériences"
        db_table = "experiences"
        ordering = ["-date_debut", "-date_creation"]

    def __str__(self):
        return f"{self.poste} - {self.entreprise}"
