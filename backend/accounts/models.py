"""Modèles du module comptes : utilisateur et rôles DZ-Cowork."""

import uuid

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

    def get_full_name(self):
        """Retourne le prénom suivi du nom."""
        return f"{self.prenom} {self.nom}".strip()

    def get_short_name(self):
        """Retourne le prénom de l'utilisateur."""
        return self.prenom
