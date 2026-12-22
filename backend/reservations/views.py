"""Vues REST du module réservations."""

from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from accounts.models import RoleUtilisateur

from .models import Reservation
from .serializers import ReservationSerializer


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
)
class ReservationViewSet(ReadOnlyModelViewSet):
    """Consultation des réservations selon le rôle de l'utilisateur."""

    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Reservation.objects.none()
        utilisateur = self.request.user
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

    @extend_schema(
        tags=["Réservations"],
        summary="Lister mes réservations",
        responses={200: ReservationSerializer(many=True)},
    )
    @action(detail=False, methods=["get"], url_path="mes-reservations")
    def mes_reservations(self, request):
        queryset = Reservation.objects.filter(etudiant=request.user).select_related(
            "salle", "etudiant"
        )
        statut = request.query_params.get("statut")
        if statut:
            queryset = queryset.filter(statut=statut)
        return Response(self.get_serializer(queryset, many=True).data)
