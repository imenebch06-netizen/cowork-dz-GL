"""Vues REST du module salles."""

from django.db import IntegrityError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from .models import Equipement, ImageSalle, Salle
from .permissions import (
    IsGestionnaire,
    IsImageSalleOwnerOrReadOnly,
    IsSalleOwnerOrReadOnly,
    _est_gestionnaire,
)
from .serializers import (
    EquipementSerializer,
    ImageSalleSerializer,
    SalleSerializer,
)


def _salles_visibles_queryset(user):
    """Retourne les salles visibles selon le rôle et l'authentification."""
    base = Salle.objects.select_related("proprietaire").prefetch_related(
        "equipements", "images"
    )
    if _est_gestionnaire(user):
        return base.filter(Q(est_active=True) | Q(proprietaire=user))
    return base.filter(est_active=True)


class EquipementViewSet(ReadOnlyModelViewSet):
    """Expose les équipements en lecture seule."""

    queryset = Equipement.objects.all()
    serializer_class = EquipementSerializer
    permission_classes = [AllowAny]


class SalleViewSet(viewsets.ModelViewSet):
    """CRUD des salles avec règles de propriété et de visibilité."""

    serializer_class = SalleSerializer
    permission_classes = [IsSalleOwnerOrReadOnly]

    def get_queryset(self):
        return _salles_visibles_queryset(self.request.user)

    def perform_create(self, serializer):
        serializer.save(proprietaire=self.request.user)

    @action(
        detail=False,
        methods=["get"],
        url_path="mes-salles",
        permission_classes=[IsGestionnaire],
    )
    def mes_salles(self, request):
        """Retourne les salles (actives et inactives) du gestionnaire connecté."""
        queryset = (
            Salle.objects.select_related("proprietaire")
            .prefetch_related("equipements", "images")
            .filter(proprietaire=request.user)
        )
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class ImageSalleListCreateView(generics.ListCreateAPIView):
    """Liste et ajoute des images pour une salle."""

    serializer_class = ImageSalleSerializer
    permission_classes = [IsImageSalleOwnerOrReadOnly]

    def get_salle(self):
        if not hasattr(self, "_salle"):
            self._salle = get_object_or_404(
                _salles_visibles_queryset(self.request.user),
                pk=self.kwargs["salle_id"],
            )
            self.check_object_permissions(self.request, self._salle)
        return self._salle

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ImageSalle.objects.none()
        return self.get_salle().images.all()

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if not getattr(self, "swagger_fake_view", False):
            context["salle"] = self.get_salle()
        return context

    def perform_create(self, serializer):
        salle = self.get_salle()
        try:
            serializer.save(salle=salle)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {"est_principale": "Cette salle possède déjà une image principale."}
            ) from exc


class ImageSalleDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Consulte, modifie ou supprime une image de salle."""

    serializer_class = ImageSalleSerializer
    permission_classes = [IsImageSalleOwnerOrReadOnly]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ImageSalle.objects.none()
        return ImageSalle.objects.select_related("salle").filter(
            salle_id=self.kwargs["salle_id"],
            salle__in=_salles_visibles_queryset(self.request.user),
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if not getattr(self, "swagger_fake_view", False) and "salle_id" in self.kwargs:
            context["salle"] = get_object_or_404(
                _salles_visibles_queryset(self.request.user),
                pk=self.kwargs["salle_id"],
            )
        return context

    def perform_update(self, serializer):
        try:
            serializer.save()
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {"est_principale": "Cette salle possède déjà une image principale."}
            ) from exc
