"""Vues REST d'authentification (inscription, connexion et profil)."""

from django.db import IntegrityError
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView as SimpleJWTTokenRefreshView

from .models import DemandeGestionnaire, Experience, User
from .permissions import IsAdmin, get_current_user
from .serializers import (
    AdministrationStatsSerializer,
    DemandeGestionnaireCreateSerializer,
    DemandeGestionnaireSerializer,
    DemandeRefusSerializer,
    ExperienceSerializer,
    LoginResponseSerializer,
    LoginSerializer,
    MeSerializer,
    RegisterSerializer,
    UserAdminSerializer,
    UserDetailSerializer,
    UserProfileSerializer,
    UserSerializer,
)
from .services import (
    AdminRoleError,
    CannotManageSuperuserError,
    DemandeDejaEnAttenteError,
    DemandeDejaTraiteeError,
    InvalidCredentialsError,
    LastSuperuserError,
    RegistreUploadError,
    RelatedDataError,
    RoleIncompatibleError,
    SelfAccountActionError,
    approuver_demande_gestionnaire,
    authenticate_user,
    construire_fiche_utilisateur,
    construire_statistiques_globales,
    create_user_account,
    creer_experience,
    delete_user_account,
    issue_tokens_for_user,
    lister_experiences,
    modifier_experience,
    refuser_demande_gestionnaire,
    register_user,
    soumettre_demande_gestionnaire,
    supprimer_experience,
    update_user_account,
    update_user_profile,
)


class RegisterView(APIView):
    """Inscription d'un nouvel étudiant (rôle ETUDIANT imposé)."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Authentification"],
        summary="Créer un compte étudiant",
        request=RegisterSerializer,
        responses={
            201: UserSerializer,
            400: OpenApiResponse(description="Données invalides."),
        },
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = register_user(**serializer.validated_data)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Connexion par e-mail/mot de passe et émission des jetons JWT."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Authentification"],
        summary="Se connecter et obtenir les jetons JWT",
        request=LoginSerializer,
        responses={
            200: LoginResponseSerializer,
            401: OpenApiResponse(description="Identifiants invalides."),
        },
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = authenticate_user(**serializer.validated_data)
        except InvalidCredentialsError:
            return Response(
                {"detail": "Identifiants invalides."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        tokens = issue_tokens_for_user(user)
        return Response(
            {
                "access": tokens["access"],
                "refresh": tokens["refresh"],
                "user": UserSerializer(user).data,
            }
        )


class MeView(APIView):
    """Profil de l'utilisateur actuellement authentifié."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Authentification"],
        summary="Consulter son profil",
        responses={
            200: MeSerializer,
            401: OpenApiResponse(description="Authentification requise."),
        },
    )
    def get(self, request):
        user = get_current_user(request)
        return Response(MeSerializer(user).data)

    @extend_schema(
        tags=["Authentification"],
        summary="Modifier son profil",
        request=UserProfileSerializer,
        responses={
            200: MeSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
        },
    )
    def patch(self, request):
        user = get_current_user(request)
        serializer = UserProfileSerializer(
            user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        user = update_user_profile(user, donnees=serializer.validated_data)
        return Response(MeSerializer(user).data)


@extend_schema_view(
    post=extend_schema(
        tags=["Authentification"],
        summary="Renouveler le jeton d'accès",
        description=("Échange un refresh token valide contre un nouvel access token."),
    )
)
class TokenRefreshView(SimpleJWTTokenRefreshView):
    """Renouvelle l'access token à partir du refresh token."""


class Conflict(APIException):
    """Conflit métier (409), par exemple une suppression impossible."""

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Conflit."
    default_code = "conflict"


@extend_schema_view(
    list=extend_schema(
        tags=["Utilisateurs"],
        summary="Lister les utilisateurs",
        description=(
            "Réservé au personnel. Filtres : `search`, `role`, `is_active`, "
            "`ordering`."
        ),
    ),
    create=extend_schema(
        tags=["Utilisateurs"],
        summary="Créer un utilisateur",
        responses={
            201: UserSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Personnel d'administration requis."),
        },
    ),
    retrieve=extend_schema(
        tags=["Utilisateurs"],
        summary="Consulter un utilisateur",
        description=(
            "Retourne la fiche complète : profil, statistiques, salles du "
            "gestionnaire, réservations récentes et dernière demande de rôle."
        ),
        responses={
            200: UserDetailSerializer,
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Administrateur requis."),
            404: OpenApiResponse(description="Utilisateur introuvable."),
        },
    ),
    update=extend_schema(
        tags=["Utilisateurs"],
        summary="Remplacer un utilisateur",
        responses={
            200: UserSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Personnel d'administration requis."),
            404: OpenApiResponse(description="Utilisateur introuvable."),
        },
    ),
    partial_update=extend_schema(
        tags=["Utilisateurs"],
        summary="Modifier partiellement un utilisateur",
        responses={
            200: UserSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Personnel d'administration requis."),
            404: OpenApiResponse(description="Utilisateur introuvable."),
        },
    ),
    destroy=extend_schema(
        tags=["Utilisateurs"],
        summary="Supprimer un utilisateur",
        responses={
            204: OpenApiResponse(description="Utilisateur supprimé."),
            400: OpenApiResponse(description="Suppression interdite."),
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Personnel d'administration requis."),
            404: OpenApiResponse(description="Utilisateur introuvable."),
            409: OpenApiResponse(description="Le compte possède encore des salles."),
        },
    ),
)
class UtilisateurViewSet(viewsets.ModelViewSet):
    """CRUD des comptes, réservé aux administrateurs."""

    permission_classes = [IsAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ("email", "nom", "prenom")
    ordering_fields = ("email", "nom", "prenom", "role", "date_creation")
    ordering = ("email",)

    def get_queryset(self):
        queryset = User.objects.all()
        role = self.request.query_params.get("role")
        if role:
            queryset = queryset.filter(role=role)
        est_actif = self.request.query_params.get("is_active")
        if est_actif in {"true", "false"}:
            queryset = queryset.filter(is_active=est_actif == "true")
        return queryset

    def get_serializer_class(self):
        if self.action == "list":
            return UserSerializer
        return UserAdminSerializer

    def retrieve(self, request, *args, **kwargs):
        utilisateur = self.get_object()
        return Response(construire_fiche_utilisateur(utilisateur))

    def perform_create(self, serializer):
        donnees = dict(serializer.validated_data)
        password = donnees.pop("password")
        try:
            serializer.instance = create_user_account(
                password=password, acteur=self.request.user, **donnees
            )
        except AdminRoleError as exc:
            raise PermissionDenied(str(exc)) from exc

    def perform_update(self, serializer):
        donnees = dict(serializer.validated_data)
        try:
            serializer.instance = update_user_account(
                serializer.instance,
                acteur=self.request.user,
                donnees=donnees,
            )
        except CannotManageSuperuserError as exc:
            raise PermissionDenied(str(exc)) from exc
        except AdminRoleError as exc:
            raise PermissionDenied(str(exc)) from exc
        except (SelfAccountActionError, LastSuperuserError) as exc:
            raise ValidationError({"detail": str(exc)}) from exc

    def perform_destroy(self, instance):
        try:
            delete_user_account(instance, acteur=self.request.user)
        except CannotManageSuperuserError as exc:
            raise PermissionDenied(str(exc)) from exc
        except (SelfAccountActionError, LastSuperuserError) as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        except RelatedDataError as exc:
            raise Conflict(str(exc)) from exc


@extend_schema_view(
    list=extend_schema(
        tags=["Demandes gestionnaire"],
        summary="Lister les demandes de gestionnaire",
        description=(
            "Un administrateur voit toutes les demandes (filtre `statut`) ; "
            "un utilisateur ne voit que les siennes."
        ),
        responses={200: DemandeGestionnaireSerializer(many=True)},
    ),
    retrieve=extend_schema(
        tags=["Demandes gestionnaire"],
        summary="Consulter une demande de gestionnaire",
        responses={200: DemandeGestionnaireSerializer},
    ),
    create=extend_schema(
        tags=["Demandes gestionnaire"],
        summary="Demander le rôle gestionnaire",
        description=(
            "Envoie le registre de commerce (multipart/form-data). La demande "
            "est ensuite approuvée ou refusée par un administrateur."
        ),
        request=DemandeGestionnaireCreateSerializer,
        responses={
            201: DemandeGestionnaireSerializer,
            400: OpenApiResponse(description="Demande invalide ou déjà en attente."),
            401: OpenApiResponse(description="Authentification requise."),
            503: OpenApiResponse(
                description="Configuration Cloudinary manquante ou indisponible."
            ),
        },
    ),
)
class DemandeGestionnaireViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Dépôt et instruction des demandes pour devenir gestionnaire."""

    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return DemandeGestionnaire.objects.none()
        utilisateur = self.request.user
        queryset = DemandeGestionnaire.objects.select_related(
            "utilisateur", "traite_par"
        )
        if (
            utilisateur.is_staff
            or utilisateur.is_superuser
            or utilisateur.role == "ADMIN"
        ):
            statut = self.request.query_params.get("statut")
            if statut:
                queryset = queryset.filter(statut=statut)
            return queryset
        return queryset.filter(utilisateur=utilisateur)

    def get_serializer_class(self):
        if self.action == "create":
            return DemandeGestionnaireCreateSerializer
        return DemandeGestionnaireSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            demande = soumettre_demande_gestionnaire(
                utilisateur=request.user,
                registre_commerce=serializer.validated_data["registre_commerce"],
            )
        except (RoleIncompatibleError, DemandeDejaEnAttenteError) as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        except RegistreUploadError as exc:
            payload = exc.erreurs_champs or {"detail": exc.detail}
            return Response(payload, status=exc.code_http)
        except IntegrityError as exc:
            raise ValidationError(
                {"detail": "Une demande est déjà en attente de traitement."}
            ) from exc
        output = DemandeGestionnaireSerializer(
            demande, context=self.get_serializer_context()
        )
        return Response(output.data, status=status.HTTP_201_CREATED)

    @extend_schema(
        tags=["Demandes gestionnaire"],
        summary="Approuver une demande",
        request=None,
        responses={
            200: DemandeGestionnaireSerializer,
            400: OpenApiResponse(description="Demande déjà traitée."),
            403: OpenApiResponse(description="Administrateur requis."),
            404: OpenApiResponse(description="Demande introuvable."),
        },
    )
    @action(detail=True, methods=["post"], permission_classes=[IsAdmin])
    def approuver(self, request, pk=None):
        demande = self.get_object()
        try:
            approuver_demande_gestionnaire(demande, acteur=request.user)
        except DemandeDejaTraiteeError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(self.get_serializer(demande).data)

    @extend_schema(
        tags=["Demandes gestionnaire"],
        summary="Refuser une demande",
        request=DemandeRefusSerializer,
        responses={
            200: DemandeGestionnaireSerializer,
            400: OpenApiResponse(description="Motif manquant ou demande déjà traitée."),
            403: OpenApiResponse(description="Administrateur requis."),
            404: OpenApiResponse(description="Demande introuvable."),
        },
    )
    @action(detail=True, methods=["post"], permission_classes=[IsAdmin])
    def refuser(self, request, pk=None):
        demande = self.get_object()
        serializer = DemandeRefusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            refuser_demande_gestionnaire(
                demande,
                acteur=request.user,
                motif_refus=serializer.validated_data["motif_refus"],
            )
        except DemandeDejaTraiteeError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(self.get_serializer(demande).data)


@extend_schema_view(
    list=extend_schema(
        tags=["Expériences"],
        summary="Lister ses expériences",
        responses={200: ExperienceSerializer(many=True)},
    ),
    create=extend_schema(
        tags=["Expériences"],
        summary="Ajouter une expérience",
        request=ExperienceSerializer,
        responses={
            201: ExperienceSerializer,
            400: OpenApiResponse(description="Données invalides."),
            401: OpenApiResponse(description="Authentification requise."),
        },
    ),
    retrieve=extend_schema(
        tags=["Expériences"],
        summary="Consulter une expérience",
        responses={200: ExperienceSerializer},
    ),
    update=extend_schema(
        tags=["Expériences"],
        summary="Remplacer une expérience",
        request=ExperienceSerializer,
        responses={200: ExperienceSerializer},
    ),
    partial_update=extend_schema(
        tags=["Expériences"],
        summary="Modifier partiellement une expérience",
        request=ExperienceSerializer,
        responses={200: ExperienceSerializer},
    ),
    destroy=extend_schema(
        tags=["Expériences"],
        summary="Supprimer une expérience",
        responses={204: OpenApiResponse(description="Expérience supprimée.")},
    ),
)
class ExperienceViewSet(viewsets.ModelViewSet):
    """CRUD des expériences de l'utilisateur connecté."""

    permission_classes = [IsAuthenticated]
    serializer_class = ExperienceSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Experience.objects.none()
        return lister_experiences(self.request.user)

    def perform_create(self, serializer):
        serializer.instance = creer_experience(
            utilisateur=self.request.user,
            donnees=serializer.validated_data,
        )

    def perform_update(self, serializer):
        serializer.instance = modifier_experience(
            serializer.instance,
            donnees=serializer.validated_data,
        )

    def perform_destroy(self, instance):
        supprimer_experience(instance)


class AdministrationStatsView(APIView):
    """Indicateurs globaux de la plateforme pour le tableau de bord admin."""

    permission_classes = [IsAdmin]

    @extend_schema(
        tags=["Administration"],
        summary="Statistiques globales de la plateforme",
        responses={200: AdministrationStatsSerializer},
    )
    def get(self, request):
        return Response(construire_statistiques_globales())
