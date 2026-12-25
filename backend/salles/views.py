"""Vues REST du module salles."""

from django.db import IntegrityError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import generics, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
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
    ImageSalleUploadSerializer,
    SalleSerializer,
)
from .services import ImageUploadError, upload_image_salle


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

    @extend_schema(tags=["Équipements"], summary="Lister les équipements")
    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    @extend_schema(tags=["Équipements"], summary="Consulter un équipement")
    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)


@extend_schema_view(
    list=extend_schema(
        tags=["Salles"],
        summary="Lister les salles visibles",
        description=(
            "Le public ne voit que les salles actives. Un gestionnaire voit en "
            "plus ses propres salles inactives."
        ),
    ),
    create=extend_schema(
        tags=["Salles"],
        summary="Créer une salle",
        description=(
            "Réservé aux gestionnaires : le propriétaire est l'utilisateur " "connecté."
        ),
        responses={
            201: SalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Rôle gestionnaire requis."),
        },
    ),
    retrieve=extend_schema(tags=["Salles"], summary="Consulter une salle"),
    update=extend_schema(
        tags=["Salles"],
        summary="Remplacer une salle",
        responses={
            200: SalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Salle introuvable."),
        },
    ),
    partial_update=extend_schema(
        tags=["Salles"],
        summary="Modifier partiellement une salle",
        responses={
            200: SalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Salle introuvable."),
        },
    ),
    destroy=extend_schema(
        tags=["Salles"],
        summary="Supprimer une salle",
        responses={
            204: OpenApiResponse(description="Salle supprimée."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Salle introuvable."),
        },
    ),
)
class SalleViewSet(viewsets.ModelViewSet):
    """CRUD des salles avec règles de propriété et de visibilité."""

    serializer_class = SalleSerializer
    permission_classes = [IsSalleOwnerOrReadOnly]

    def get_queryset(self):
        return _salles_visibles_queryset(self.request.user)

    def perform_create(self, serializer):
        serializer.save(proprietaire=self.request.user)

    @extend_schema(
        tags=["Salles"],
        summary="Lister mes salles",
        description=(
            "Salles actives et inactives du gestionnaire connecté, y compris "
            "celles qui ne sont pas publiées."
        ),
        responses={
            200: SalleSerializer(many=True),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Rôle gestionnaire requis."),
        },
    )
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


@extend_schema_view(
    get=extend_schema(tags=["Salles"], summary="Lister les images d'une salle"),
    post=extend_schema(
        tags=["Salles"],
        summary="Ajouter une image à une salle",
        description=(
            "Réservé au propriétaire de la salle. Une seule image peut être "
            "principale par salle."
        ),
        responses={
            201: ImageSalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Salle introuvable."),
        },
    ),
)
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


@extend_schema_view(
    get=extend_schema(tags=["Salles"], summary="Consulter une image de salle"),
    put=extend_schema(
        tags=["Salles"],
        summary="Remplacer une image de salle",
        responses={
            200: ImageSalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Image introuvable."),
        },
    ),
    patch=extend_schema(
        tags=["Salles"],
        summary="Modifier partiellement une image de salle",
        responses={
            200: ImageSalleSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Image introuvable."),
        },
    ),
    delete=extend_schema(
        tags=["Salles"],
        summary="Supprimer une image de salle",
        responses={
            204: OpenApiResponse(description="Image supprimée."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Propriétaire de la salle requis."),
            404: OpenApiResponse(description="Image introuvable."),
        },
    ),
)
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


@extend_schema(
    tags=["Salles"],
    summary="Importer une photo de salle vers Cloudinary",
    description=(
        "Réservé au gestionnaire propriétaire. Accepte un fichier JPEG, PNG ou "
        "WEBP de 5 Mo maximum dans le champ `image`, avec `legende` et "
        "`est_principale` optionnels."
    ),
    request=ImageSalleUploadSerializer,
    responses={
        201: ImageSalleSerializer,
        400: OpenApiResponse(description="Fichier ou données invalides."),
        401: OpenApiResponse(description="Authentification requise."),
        403: OpenApiResponse(description="Propriétaire de la salle requis."),
        404: OpenApiResponse(description="Salle introuvable."),
        503: OpenApiResponse(
            description="Configuration Cloudinary manquante ou indisponible."
        ),
    },
)
class ImageSalleUploadView(generics.GenericAPIView):
    """Upload multipart d'une image vers Cloudinary pour une salle."""

    serializer_class = ImageSalleUploadSerializer
    permission_classes = [IsImageSalleOwnerOrReadOnly]
    parser_classes = [MultiPartParser, FormParser]

    def get_salle(self):
        if not hasattr(self, "_salle"):
            self._salle = get_object_or_404(
                _salles_visibles_queryset(self.request.user),
                pk=self.kwargs["salle_id"],
            )
            self.check_object_permissions(self.request, self._salle)
        return self._salle

    def post(self, request, *args, **kwargs):
        salle = self.get_salle()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            image = upload_image_salle(
                salle,
                serializer.validated_data["image"],
                legende=serializer.validated_data.get("legende", ""),
                est_principale=serializer.validated_data.get("est_principale", False),
            )
        except ImageUploadError as exc:
            payload = exc.erreurs_champs or {"detail": exc.detail}
            return Response(payload, status=exc.code_http)

        return Response(ImageSalleSerializer(image).data, status=201)
