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


class TableauDeBordReservationsSerializer(serializers.Serializer):
    """Indicateurs agrégés du tableau de bord des réservations gestionnaire."""

    total = serializers.IntegerField(
        min_value=0,
        help_text="Nombre total de réservations des salles du gestionnaire.",
    )
    a_venir = serializers.IntegerField(
        min_value=0, help_text="Réservations dont le créneau est à venir."
    )
    en_cours = serializers.IntegerField(
        min_value=0, help_text="Réservations dont le créneau est en cours."
    )
    terminees = serializers.IntegerField(
        min_value=0, help_text="Réservations terminées."
    )
    annulees = serializers.IntegerField(min_value=0, help_text="Réservations annulées.")
    revenu_total = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        help_text="Somme des tarifs finaux hors réservations annulées, en DA.",
    )
