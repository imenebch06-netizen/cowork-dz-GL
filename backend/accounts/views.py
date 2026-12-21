"""Vues REST d'authentification (inscription, connexion et profil)."""

from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView as SimpleJWTTokenRefreshView

from .permissions import get_current_user
from .serializers import (
    LoginResponseSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .services import (
    InvalidCredentialsError,
    authenticate_user,
    issue_tokens_for_user,
    register_user,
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
