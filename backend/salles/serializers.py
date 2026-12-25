"""Serializers REST pour le module salles."""

from datetime import time

from rest_framework import serializers
from rest_framework.settings import api_settings

from .models import Equipement, ImageSalle, Salle


class EquipementSerializer(serializers.ModelSerializer):
    """Sérialise un équipement de salle."""

    class Meta:
        model = Equipement
        fields = ("id", "nom", "categorie")
        read_only_fields = ("id",)


class ImageSalleSerializer(serializers.ModelSerializer):
    """Sérialise une image externe associée à une salle."""

    class Meta:
        model = ImageSalle
        fields = ("id", "url", "legende", "est_principale", "ordre", "cree_le")
        read_only_fields = ("id", "cree_le")

    def validate(self, attrs):
        salle = self.context.get("salle") or (
            self.instance.salle if self.instance else None
        )
        est_principale = attrs.get(
            "est_principale",
            self.instance.est_principale if self.instance else False,
        )

        if est_principale is True and salle is not None:
            qs = ImageSalle.objects.filter(salle=salle, est_principale=True)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"est_principale": "Cette salle possède déjà une image principale."}
                )

        return attrs


class ImageSalleUploadSerializer(serializers.Serializer):
    """Entrée multipart de l'upload d'image (validation du fichier dans le service)."""

    image = serializers.FileField(
        help_text="Fichier JPEG, PNG ou WEBP de 5 Mo maximum."
    )
    legende = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )
    est_principale = serializers.BooleanField(required=False, default=False)


class SalleSerializer(serializers.ModelSerializer):
    """Sérialise une salle et ses relations en lecture/écriture."""

    proprietaire = serializers.PrimaryKeyRelatedField(read_only=True)
    equipements = EquipementSerializer(many=True, read_only=True)
    equipement_ids = serializers.PrimaryKeyRelatedField(
        source="equipements",
        queryset=Equipement.objects.all(),
        many=True,
        required=False,
        write_only=True,
    )
    images = ImageSalleSerializer(many=True, read_only=True)

    class Meta:
        model = Salle
        fields = (
            "id",
            "proprietaire",
            "nom",
            "capacite",
            "tarif_horaire",
            "description",
            "fermee_jours_feries",
            "est_active",
            "type_salle",
            "surface_m2",
            "etage",
            "adresse",
            "ville",
            "wilaya",
            "latitude",
            "longitude",
            "heure_ouverture",
            "heure_fermeture",
            "equipements",
            "equipement_ids",
            "images",
            "cree_le",
            "modifie_le",
        )
        read_only_fields = ("id", "proprietaire", "cree_le", "modifie_le")

    def validate(self, attrs):
        """Valide les horaires et coordonnées, en gérant POST et PATCH."""
        errors = {}

        heure_ouverture = attrs.get("heure_ouverture")
        heure_fermeture = attrs.get("heure_fermeture")
        latitude = attrs.get("latitude")
        longitude = attrs.get("longitude")

        if self.instance is None:
            if heure_ouverture is None:
                heure_ouverture = time(8, 0)
            if heure_fermeture is None:
                heure_fermeture = time(20, 0)
        else:
            if "heure_ouverture" not in attrs:
                heure_ouverture = self.instance.heure_ouverture
            if "heure_fermeture" not in attrs:
                heure_fermeture = self.instance.heure_fermeture
            if "latitude" not in attrs:
                latitude = self.instance.latitude
            if "longitude" not in attrs:
                longitude = self.instance.longitude

        if (
            heure_ouverture is not None
            and heure_fermeture is not None
            and heure_fermeture <= heure_ouverture
        ):
            errors["heure_fermeture"] = (
                "L'heure de fermeture doit être postérieure à l'heure d'ouverture."
            )

        if (latitude is None) != (longitude is None):
            errors[api_settings.NON_FIELD_ERRORS_KEY] = (
                "La latitude et la longitude doivent être renseignées ensemble."
            )

        if errors:
            raise serializers.ValidationError(errors)

        return attrs
