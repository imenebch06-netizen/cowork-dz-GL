"""Vues REST d'authentification (inscription, connexion et profil)."""

from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import filters, status, viewsets
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView as SimpleJWTTokenRefreshView

from .models import User
from .permissions import IsStaff, get_current_user
from .serializers import (
    LoginResponseSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserAdminSerializer,
    UserSerializer,
)
from .services import (
    CannotManageSuperuserError,
    InvalidCredentialsError,
    LastSuperuserError,
    RelatedDataError,
    SelfAccountActionError,
    authenticate_user,
    create_user_account,
    delete_user_account,
    issue_tokens_for_user,
    register_user,
    update_user_account,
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
            200: UserSerializer,
            401: OpenApiResponse(description="Authentification requise."),
        },
    )
    def get(self, request):
        user = get_current_user(request)
        return Response(UserSerializer(user).data)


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
        responses={
            200: UserSerializer,
            401: OpenApiResponse(description="Authentification requise."),
            403: OpenApiResponse(description="Personnel d'administration requis."),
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
    """CRUD des comptes, réservé au personnel d'administration."""

    permission_classes = [IsStaff]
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
        if self.action in {"list", "retrieve"}:
            return UserSerializer
        return UserAdminSerializer

    def perform_create(self, serializer):
        donnees = dict(serializer.validated_data)
        password = donnees.pop("password")
        serializer.instance = create_user_account(password=password, **donnees)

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
