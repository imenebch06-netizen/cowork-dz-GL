"""Serializers REST du module comptes."""

from pathlib import Path

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import DemandeGestionnaire, Experience, User

TAILLE_MAX_REGISTRE = 5 * 1024 * 1024
EXTENSIONS_REGISTRE = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}

CHAMPS_PROFIL = (
    "occupation",
    "adresse",
    "telephone",
    "age",
    "etudes",
)


class UserSerializer(serializers.ModelSerializer):
    """Représentation publique d'un utilisateur (sans mot de passe)."""

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "nom",
            "prenom",
            "role",
            "is_active",
            "is_staff",
            "is_superuser",
            "date_creation",
            *CHAMPS_PROFIL,
        )
        read_only_fields = fields


class ExperienceSerializer(serializers.ModelSerializer):
    """Expérience structurée : poste, entreprise, dates et description."""

    class Meta:
        model = Experience
        fields = (
            "id",
            "poste",
            "entreprise",
            "date_debut",
            "date_fin",
            "description",
            "date_creation",
        )
        read_only_fields = ("id", "date_creation")

    def to_internal_value(self, data):
        if hasattr(data, "copy"):
            data = data.copy()
        if "date" in data and "date_debut" not in data:
            data["date_debut"] = data["date"]
        return super().to_internal_value(data)

    def validate(self, attrs):
        date_debut = attrs.get("date_debut", getattr(self.instance, "date_debut", None))
        date_fin = attrs.get("date_fin", getattr(self.instance, "date_fin", None))
        if date_debut and date_fin and date_fin < date_debut:
            raise serializers.ValidationError(
                {
                    "date_fin": (
                        "La date de fin doit être postérieure ou égale à la date "
                        "de début."
                    )
                }
            )
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    """Mise à jour de son propre profil par l'utilisateur connecté."""

    age = serializers.IntegerField(
        min_value=1,
        max_value=120,
        allow_null=True,
        required=False,
    )

    class Meta:
        model = User
        fields = ("email", "nom", "prenom", *CHAMPS_PROFIL)
        extra_kwargs = {"email": {"validators": []}}

    def to_internal_value(self, data):
        if hasattr(data, "copy"):
            data = data.copy()
        if "addresse" in data and "adresse" not in data:
            data["adresse"] = data["addresse"]
        return super().to_internal_value(data)

    def validate_email(self, value):
        email = value.strip().lower()
        queryset = User.objects.filter(email__iexact=email)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "Un compte existe déjà avec cette adresse e-mail."
            )
        return email


class MeSerializer(UserSerializer):
    """Profil de l'utilisateur connecté, avec ses expériences."""

    experiences = ExperienceSerializer(many=True, read_only=True)

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ("experiences",)
        read_only_fields = fields


class UserAdminSerializer(serializers.ModelSerializer):
    """Création et modification d'un compte par le personnel autorisé."""

    password = serializers.CharField(
        write_only=True,
        required=False,
        trim_whitespace=False,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "password",
            "nom",
            "prenom",
            "role",
            "is_active",
            "date_creation",
            *CHAMPS_PROFIL,
        )
        read_only_fields = ("id", "date_creation")
        extra_kwargs = {"email": {"validators": []}}

    def validate_email(self, value):
        email = value.strip().lower()
        queryset = User.objects.filter(email__iexact=email)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "Un compte existe déjà avec cette adresse e-mail."
            )
        return email

    def validate_password(self, value):
        validate_password(value, self.instance)
        return value

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError(
                {"password": "Le mot de passe est obligatoire à la création."}
            )
        return attrs


class RegisterSerializer(serializers.ModelSerializer):
    """Valide les données d'inscription d'un nouvel étudiant."""

    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ("email", "password", "nom", "prenom")
        extra_kwargs = {"email": {"validators": []}}

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "Un compte existe déjà avec cette adresse e-mail."
            )
        return email

    def validate_password(self, value):
        validate_password(value)
        return value


class LoginSerializer(serializers.Serializer):
    """Valide les identifiants de connexion."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        return value.strip().lower()


class LoginResponseSerializer(serializers.Serializer):
    """Réponse de connexion : jetons JWT et profil de l'utilisateur."""

    access = serializers.CharField(read_only=True)
    refresh = serializers.CharField(read_only=True)
    user = UserSerializer(read_only=True)


class UserDetailSerializer(UserSerializer):
    """Fiche administration d'un utilisateur, avec agrégats d'activité."""

    statistiques = serializers.DictField(read_only=True)
    salles = serializers.ListField(child=serializers.DictField(), read_only=True)
    reservations_recentes = serializers.ListField(
        child=serializers.DictField(), read_only=True
    )
    demande_gestionnaire = serializers.DictField(allow_null=True, read_only=True)
    experiences = ExperienceSerializer(many=True, read_only=True)

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + (
            "experiences",
            "statistiques",
            "salles",
            "reservations_recentes",
            "demande_gestionnaire",
        )
        read_only_fields = fields


class DemandeGestionnaireSerializer(serializers.ModelSerializer):
    """Représentation d'une demande pour devenir gestionnaire."""

    utilisateur = UserSerializer(read_only=True)
    traite_par = UserSerializer(read_only=True)
    statut_display = serializers.CharField(source="get_statut_display", read_only=True)

    class Meta:
        model = DemandeGestionnaire
        fields = (
            "id",
            "utilisateur",
            "registre_commerce",
            "statut",
            "statut_display",
            "motif_refus",
            "date_demande",
            "date_traitement",
            "traite_par",
        )
        read_only_fields = fields


class DemandeGestionnaireCreateSerializer(serializers.ModelSerializer):
    """Dépôt d'une demande : registre de commerce uniquement (fichier monté)."""

    registre_commerce = serializers.FileField()

    class Meta:
        model = DemandeGestionnaire
        fields = ("registre_commerce",)

    def validate_registre_commerce(self, value):
        if value.size > TAILLE_MAX_REGISTRE:
            raise serializers.ValidationError(
                "Le registre de commerce ne doit pas dépasser 5 Mo."
            )
        extension = Path(value.name).suffix.lower()
        if extension not in EXTENSIONS_REGISTRE:
            raise serializers.ValidationError(
                "Format non pris en charge : PDF, PNG, JPEG ou WEBP attendu."
            )
        return value


class DemandeRefusSerializer(serializers.Serializer):
    """Motif obligatoire pour refuser une demande."""

    motif_refus = serializers.CharField(
        max_length=1000,
        error_messages={
            "blank": "Le motif de refus est obligatoire.",
            "required": "Le motif de refus est obligatoire.",
        },
    )


class AdministrationStatsSerializer(serializers.Serializer):
    """Agrégats globaux affichés sur le tableau de bord administrateur."""

    utilisateurs = serializers.DictField()
    salles = serializers.DictField()
    reservations = serializers.DictField()
    demandes_gestionnaire = serializers.DictField()
