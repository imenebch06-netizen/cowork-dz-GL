"""Vues REST du module réservations."""

from decimal import Decimal

from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from accounts.models import RoleUtilisateur

from .models import Reservation
from .serializers import (
    ApercuTarifSerializer,
    ReservationCreateSerializer,
    ReservationSerializer,
    TableauDeBordReservationsSerializer,
)
from .services import (
    ConflitReservation,
    ErreurReservation,
    annuler_reservation,
    apercu_tarif,
    create_reservation,
    synchroniser_statuts_reservations,
    tableau_de_bord_reservations,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Réservations"],
        summary="Lister les réservations visibles",
        description=(
            "Un administrateur voit tout, un gestionnaire les réservations de "
            "ses salles et un étudiant uniquement les siennes."
        ),
    ),
    retrieve=extend_schema(
        tags=["Réservations"],
        summary="Consulter une réservation",
    ),
    create=extend_schema(
        tags=["Réservations"],
        summary="Créer une réservation",
        description=(
            "Réservation d'un créneau futur par l'utilisateur authentifié : "
            "quota de 2 réservations actives, horaires d'ouverture, tarif "
            "calculé côté serveur et anti-chevauchement atomique."
        ),
        request=ReservationCreateSerializer,
        responses={
            201: ReservationSerializer,
            400: OpenApiResponse(description="Données ou règles métier invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            409: OpenApiResponse(
                description="Le créneau est déjà réservé dans cette salle."
            ),
        },
    ),
)
class ReservationViewSet(mixins.CreateModelMixin, ReadOnlyModelViewSet):
    """Consultation et création des réservations selon le rôle."""

    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "create":
            return ReservationCreateSerializer
        return super().get_serializer_class()

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Reservation.objects.none()
        utilisateur = self.request.user
        synchroniser_statuts_reservations()
        queryset = Reservation.objects.select_related("salle", "etudiant")

        if not (
            utilisateur.is_staff
            or utilisateur.is_superuser
            or utilisateur.role == RoleUtilisateur.ADMIN
        ):
            if utilisateur.est_gestionnaire():
                queryset = queryset.filter(salle__proprietaire=utilisateur)
            else:
                queryset = queryset.filter(etudiant=utilisateur)

        statut = self.request.query_params.get("statut")
        if statut:
            queryset = queryset.filter(statut=statut)
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            reservation = create_reservation(request.user, **serializer.validated_data)
        except ConflitReservation as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        except ErreurReservation as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        data = ReservationSerializer(
            reservation, context=self.get_serializer_context()
        ).data
        return Response(data, status=status.HTTP_201_CREATED)

    @extend_schema(
        tags=["Réservations"],
        summary="Annuler une réservation",
        description=(
            "Annule une réservation à venir appartenant à l'utilisateur "
            "authentifié. Seule une réservation au statut A_VENIR peut être annulée."
        ),
        request=None,
        responses={
            200: ReservationSerializer,
            400: OpenApiResponse(description="Réservation non annulable."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Réservation d'un autre utilisateur."),
            404: OpenApiResponse(description="Réservation introuvable."),
        },
    )
    @action(detail=True, methods=["post"], url_path="annuler")
    def annuler(self, request, pk=None):
        # On ne passe pas par self.get_object() : son queryset dépend du rôle
        # (gestionnaire -> salles possédées), alors que l'annulation est toujours
        # faite en tant que réservataire (cf. /mes-reservations/).
        reservation = get_object_or_404(
            Reservation.objects.select_related("salle", "etudiant"),
            pk=pk,
        )
        try:
            reservation = annuler_reservation(request.user, reservation)
        except ErreurReservation as exc:
            return Response({"detail": str(exc)}, status=exc.status)

        data = ReservationSerializer(
            reservation, context=self.get_serializer_context()
        ).data
        return Response(data)

    @extend_schema(
        tags=["Réservations"],
        summary="Lister mes réservations",
        responses={200: ReservationSerializer(many=True)},
    )
    @action(detail=False, methods=["get"], url_path="mes-reservations")
    def mes_reservations(self, request):
        synchroniser_statuts_reservations(request.user)
        queryset = Reservation.objects.filter(etudiant=request.user).select_related(
            "salle", "etudiant"
        )
        statut = request.query_params.get("statut")
        if statut:
            queryset = queryset.filter(statut=statut)
        return Response(self.get_serializer(queryset, many=True).data)

    @extend_schema(
        tags=["Réservations"],
        summary="Tableau de bord global des réservations",
        description=(
            "Statistiques agrégées des réservations des salles appartenant au "
            "gestionnaire connecté. Les administrateurs disposent du tableau de "
            "bord plateforme (/api/administration/statistiques/)."
        ),
        responses={
            200: TableauDeBordReservationsSerializer,
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Réservé au rôle gestionnaire."),
        },
    )
    @action(detail=False, methods=["get"], url_path="tableau-de-bord")
    def tableau_de_bord(self, request):
        try:
            statistiques = tableau_de_bord_reservations(request.user)
        except ErreurReservation as exc:
            return Response({"detail": str(exc)}, status=exc.status)
        serializer = TableauDeBordReservationsSerializer(statistiques)
        return Response(serializer.data)

    @extend_schema(
        tags=["Réservations"],
        summary="Aperçu du tarif d'une réservation",
        description=(
            "Calcule le tarif sans créer de réservation, avec les mêmes règles "
            "que POST /api/reservations/."
        ),
        parameters=[ApercuTarifSerializer],
        responses={
            200: OpenApiResponse(description="Détail du tarif calculé."),
            400: OpenApiResponse(description="Créneau ou salle invalide."),
            401: OpenApiResponse(description="Authentification requise."),
        },
    )
    @action(detail=False, methods=["get"], url_path="apercu-tarif")
    def apercu_tarif_view(self, request):
        serializer = ApercuTarifSerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        try:
            tarif = apercu_tarif(request.user, **serializer.validated_data)
        except ErreurReservation as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                cle: str(valeur) if isinstance(valeur, Decimal) else valeur
                for cle, valeur in tarif.items()
            }
        )
