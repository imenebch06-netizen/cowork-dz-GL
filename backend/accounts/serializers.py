"""Serializers REST du module comptes."""

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User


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
        )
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
