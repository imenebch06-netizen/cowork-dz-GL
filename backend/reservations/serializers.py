"""Serializers REST du module réservations."""

from rest_framework import serializers

from salles.models import Salle

from .models import Reservation


class SalleResumeSerializer(serializers.ModelSerializer):
    """Résumé d'une salle affiché dans une réservation."""

    class Meta:
        model = Salle
        fields = (
            "id",
            "nom",
            "ville",
            "capacite",
            "tarif_horaire",
            "est_active",
        )
        read_only_fields = fields


class ReservationSerializer(serializers.ModelSerializer):
    """Représentation en lecture d'une réservation."""

    salle = SalleResumeSerializer(read_only=True)
    etudiant_email = serializers.EmailField(source="etudiant.email", read_only=True)
    statut_display = serializers.CharField(source="get_statut_display", read_only=True)
    duree_minutes = serializers.IntegerField(read_only=True)

    class Meta:
        model = Reservation
        fields = (
            "id",
            "salle",
            "etudiant_email",
            "debut",
            "fin",
            "duree_minutes",
            "statut",
            "statut_display",
            "tarif_base",
            "montant_reduction",
            "tarif_final",
            "tarif_ferie_applique",
            "cree_le",
        )
        read_only_fields = fields


class ReservationCreateSerializer(serializers.Serializer):
    """Données attendues pour créer une réservation (US-14)."""

    salle = serializers.PrimaryKeyRelatedField(
        queryset=Salle.objects.all(),
        error_messages={"does_not_exist": "Cette salle est introuvable."},
    )
    debut = serializers.DateTimeField()
    fin = serializers.DateTimeField()

    def validate(self, attrs):
        if attrs["fin"] <= attrs["debut"]:
            raise serializers.ValidationError(
                {"fin": "La fin doit être postérieure au début."}
            )
        return attrs


class ApercuTarifSerializer(ReservationCreateSerializer):
    """Paramètres de l'aperçu tarifaire : mêmes champs que la création."""
