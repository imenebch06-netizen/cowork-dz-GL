"""Tests d'authentification, de rôles et de permissions (US-01 à US-03)."""

from types import SimpleNamespace

import pytest
from django.contrib.auth.models import AnonymousUser
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.response import Response
from rest_framework.test import APIClient, APIRequestFactory, force_authenticate
from rest_framework.views import APIView

from accounts.models import RoleUtilisateur, User
from accounts.permissions import (
    IsGestionnaire,
    IsGestionnaireOwner,
    IsOwner,
    IsOwnerOrGestionnaire,
    get_current_user,
    require_role,
)

pytestmark = pytest.mark.django_db

REGISTER_URL = "/api/auth/register/"
LOGIN_URL = "/api/auth/login/"
REFRESH_URL = "/api/auth/refresh/"
ME_URL = "/api/auth/me/"
STRONG_PASSWORD = "MotDePasse!2026"


@pytest.fixture
def api_client():
    """Client DRF isolé pour chaque test."""
    return APIClient()


@pytest.fixture
def etudiant():
    """Un étudiant actif inscrit via le gestionnaire de modèle."""
    return User.objects.create_user(
        email="etudiant@example.dz",
        password=STRONG_PASSWORD,
        nom="Benali",
        prenom="Amine",
    )


@pytest.fixture
def gestionnaire():
    """Un gestionnaire actif."""
    return User.objects.create_user(
        email="gestionnaire@example.dz",
        password=STRONG_PASSWORD,
        nom="Kaci",
        prenom="Nadia",
        role=RoleUtilisateur.GESTIONNAIRE,
    )


@pytest.fixture
def autre_etudiant():
    """Un second étudiant pour les contrôles de propriété."""
    return User.objects.create_user(
        email="autre@example.dz",
        password=STRONG_PASSWORD,
        nom="Saidi",
        prenom="Yasmine",
    )


def register_payload(**overrides):
    """Construit un corps d'inscription valide et surchargeable."""
    payload = {
        "email": "nouvel.etudiant@example.dz",
        "password": STRONG_PASSWORD,
        "nom": "Cherif",
        "prenom": "Lina",
    }
    payload.update(overrides)
    return payload


def login(api_client, email, password):
    """Authentifie un utilisateur et retourne la réponse JSON de connexion."""
    response = api_client.post(
        LOGIN_URL,
        {"email": email, "password": password},
        format="json",
    )
    assert response.status_code == status.HTTP_200_OK
    return response.json()


def build_gestionnaire_view():
    """Construit une vue DRF protégée par le rôle gestionnaire."""

    class GestionnaireOnlyView(APIView):
        permission_classes = [require_role(RoleUtilisateur.GESTIONNAIRE)]

        def get(self, request):
            return Response({"autorise": True})

    return GestionnaireOnlyView.as_view()


# US-01 : comptes utilisateurs et inscription


def test_register_creates_etudiant_with_argon2_hash(api_client):
    response = api_client.post(
        REGISTER_URL,
        register_payload(email="Nouvel.Etudiant@Example.DZ"),
        format="json",
    )

    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["email"] == "nouvel.etudiant@example.dz"
    assert data["nom"] == "Cherif"
    assert data["prenom"] == "Lina"
    assert data["role"] == RoleUtilisateur.ETUDIANT
    assert "password" not in data
    assert "date_creation" in data

    user = User.objects.get(email="nouvel.etudiant@example.dz")
    assert str(user.id) == data["id"]
    assert user.check_password(STRONG_PASSWORD)
    assert user.password.startswith("argon2")
    assert user.role == RoleUtilisateur.ETUDIANT
    assert user.is_active is True


def test_register_ignores_requested_gestionnaire_role(api_client):
    response = api_client.post(
        REGISTER_URL,
        register_payload(role=RoleUtilisateur.GESTIONNAIRE),
        format="json",
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["role"] == RoleUtilisateur.ETUDIANT
    user = User.objects.get(email="nouvel.etudiant@example.dz")
    assert user.role == RoleUtilisateur.ETUDIANT


def test_register_rejects_case_insensitive_duplicate_email(api_client, etudiant):
    response = api_client.post(
        REGISTER_URL,
        register_payload(email="ETUDIANT@Example.DZ"),
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "email" in response.json()
    assert User.objects.count() == 1


def test_register_rejects_weak_password(api_client):
    response = api_client.post(
        REGISTER_URL,
        register_payload(password="12345678"),
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "password" in response.json()
    assert not User.objects.filter(email="nouvel.etudiant@example.dz").exists()


def test_register_rejects_invalid_email(api_client):
    response = api_client.post(
        REGISTER_URL,
        register_payload(email="pas-un-email"),
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "email" in response.json()


def test_create_superuser_is_gestionnaire_and_staff():
    admin = User.objects.create_superuser(
        email="Admin@Example.DZ",
        password=STRONG_PASSWORD,
        nom="Admin",
        prenom="Root",
    )

    assert admin.email == "admin@example.dz"
    assert admin.role == RoleUtilisateur.GESTIONNAIRE
    assert admin.is_staff is True
    assert admin.is_superuser is True
    assert admin.est_gestionnaire() is True
    assert admin.check_password(STRONG_PASSWORD)


def test_admin_add_user_page_renders_custom_form(client):
    admin = User.objects.create_superuser(
        email="admin@example.dz",
        password=STRONG_PASSWORD,
        nom="Admin",
        prenom="Root",
    )
    client.force_login(admin)

    response = client.get("/admin/accounts/user/add/")

    assert response.status_code == status.HTTP_200_OK
    content = response.content.decode()
    assert 'name="email"' in content
    assert 'name="role"' in content


# US-02 : connexion JWT et rôle gestionnaire


def test_login_returns_jwt_tokens_and_user(api_client, etudiant):
    data = login(api_client, "ETUDIANT@Example.DZ", STRONG_PASSWORD)

    assert data["access"]
    assert data["refresh"]
    assert data["user"]["id"] == str(etudiant.id)
    assert data["user"]["email"] == etudiant.email
    assert data["user"]["nom"] == etudiant.nom
    assert data["user"]["prenom"] == etudiant.prenom
    assert data["user"]["role"] == RoleUtilisateur.ETUDIANT
    assert data["user"]["date_creation"]
    assert "password" not in data["user"]


def test_login_returns_gestionnaire_role(api_client, gestionnaire):
    data = login(api_client, gestionnaire.email, STRONG_PASSWORD)

    assert data["user"]["role"] == RoleUtilisateur.GESTIONNAIRE


@pytest.mark.parametrize(
    ("email", "password"),
    [
        ("etudiant@example.dz", "MauvaisMotDePasse!2026"),
        ("inconnu@example.dz", STRONG_PASSWORD),
    ],
)
def test_login_rejects_invalid_credentials(api_client, etudiant, email, password):
    response = api_client.post(
        LOGIN_URL,
        {"email": email, "password": password},
        format="json",
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response.json()["detail"] == "Identifiants invalides."


def test_login_rejects_inactive_user(api_client, etudiant):
    etudiant.is_active = False
    etudiant.save(update_fields=["is_active"])

    response = api_client.post(
        LOGIN_URL,
        {"email": etudiant.email, "password": STRONG_PASSWORD},
        format="json",
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response.json()["detail"] == "Identifiants invalides."


def test_me_requires_authentication(api_client):
    response = api_client.get(ME_URL)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


def test_me_returns_authenticated_user(api_client, etudiant):
    tokens = login(api_client, etudiant.email, STRONG_PASSWORD)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

    response = api_client.get(ME_URL)

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["id"] == str(etudiant.id)
    assert response.json()["email"] == etudiant.email
    assert "password" not in response.json()


def test_refresh_returns_usable_access_token(api_client, etudiant):
    tokens = login(api_client, etudiant.email, STRONG_PASSWORD)
    api_client.credentials()

    response = api_client.post(
        REFRESH_URL,
        {"refresh": tokens["refresh"]},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    new_access = response.json()["access"]
    assert new_access

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {new_access}")
    assert api_client.get(ME_URL).status_code == status.HTTP_200_OK


def test_refresh_rejects_invalid_token(api_client):
    response = api_client.post(
        REFRESH_URL,
        {"refresh": "jeton-invalide"},
        format="json",
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


# US-03 : permissions RBAC et contrôle de propriété


def test_est_gestionnaire_reflects_role(etudiant, gestionnaire):
    assert etudiant.est_gestionnaire() is False
    assert gestionnaire.est_gestionnaire() is True


def test_require_role_returns_403_for_etudiant_and_200_for_gestionnaire(
    etudiant, gestionnaire
):
    factory = APIRequestFactory()
    view = build_gestionnaire_view()

    request = factory.get("/gestion/")
    force_authenticate(request, user=etudiant)
    response = view(request)
    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert response.data["detail"] == "Votre rôle ne permet pas cette action."

    request = factory.get("/gestion/")
    force_authenticate(request, user=gestionnaire)
    response = view(request)
    assert response.status_code == status.HTTP_200_OK
    assert response.data == {"autorise": True}


def test_require_role_denies_anonymous_request():
    request = APIRequestFactory().get("/gestion/")
    response = build_gestionnaire_view()(request)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


def test_require_role_factory_rejects_empty_roles():
    with pytest.raises(ValueError):
        require_role()


def test_require_role_accepts_multiple_roles(etudiant, gestionnaire):
    permission_class = require_role(
        RoleUtilisateur.ETUDIANT,
        RoleUtilisateur.GESTIONNAIRE,
    )
    permission = permission_class()

    request = APIRequestFactory().get("/")
    request.user = etudiant
    assert permission.has_permission(request, None) is True

    request.user = gestionnaire
    assert permission.has_permission(request, None) is True

    request.user = AnonymousUser()
    assert permission.has_permission(request, None) is False


def test_is_gestionnaire_permission_checks_role(etudiant, gestionnaire):
    request = APIRequestFactory().get("/")

    request.user = etudiant
    assert IsGestionnaire().has_permission(request, None) is False

    request.user = gestionnaire
    assert IsGestionnaire().has_permission(request, None) is True

    request.user = AnonymousUser()
    assert IsGestionnaire().has_permission(request, None) is False


def test_get_current_user_returns_authenticated_user_or_raises(etudiant):
    request = APIRequestFactory().get("/")
    request.user = etudiant
    assert get_current_user(request) is etudiant

    request.user = AnonymousUser()
    with pytest.raises(NotAuthenticated):
        get_current_user(request)


def test_owner_permission_restricts_access_to_object_owner(
    etudiant, gestionnaire, autre_etudiant
):
    permission = IsOwner()

    def request_for(user):
        request = APIRequestFactory().get("/")
        request.user = user
        return request

    salle = SimpleNamespace(proprietaire=gestionnaire)
    reservation = SimpleNamespace(etudiant=etudiant)

    assert (
        permission.has_object_permission(request_for(gestionnaire), None, salle) is True
    )
    assert (
        permission.has_object_permission(request_for(autre_etudiant), None, salle)
        is False
    )
    assert (
        permission.has_object_permission(request_for(etudiant), None, reservation)
        is True
    )
    assert (
        permission.has_object_permission(request_for(autre_etudiant), None, reservation)
        is False
    )
    assert (
        permission.has_object_permission(
            request_for(AnonymousUser()), None, reservation
        )
        is False
    )


def test_owner_or_gestionnaire_also_allows_any_gestionnaire(
    etudiant, gestionnaire, autre_etudiant
):
    permission = IsOwnerOrGestionnaire()

    def request_for(user):
        request = APIRequestFactory().get("/")
        request.user = user
        return request

    salle = SimpleNamespace(proprietaire=autre_etudiant)

    assert (
        permission.has_object_permission(request_for(autre_etudiant), None, salle)
        is True
    )
    assert permission.has_object_permission(request_for(etudiant), None, salle) is False
    assert (
        permission.has_object_permission(request_for(gestionnaire), None, salle) is True
    )
    assert (
        permission.has_object_permission(request_for(AnonymousUser()), None, salle)
        is False
    )


def test_gestionnaire_owner_requires_role_and_ownership(
    etudiant, gestionnaire, autre_etudiant
):
    permission = IsGestionnaireOwner()

    def request_for(user):
        request = APIRequestFactory().get("/")
        request.user = user
        return request

    salle = SimpleNamespace(proprietaire=gestionnaire)
    autre_salle = SimpleNamespace(proprietaire=autre_etudiant)

    assert permission.has_permission(request_for(etudiant), None) is False
    assert permission.has_permission(request_for(gestionnaire), None) is True
    assert (
        permission.has_object_permission(request_for(gestionnaire), None, salle) is True
    )
    assert (
        permission.has_object_permission(request_for(gestionnaire), None, autre_salle)
        is False
    )
    assert permission.has_object_permission(request_for(etudiant), None, salle) is False


def test_owner_fields_can_be_overridden_by_view(gestionnaire, autre_etudiant):
    permission = IsOwner()
    view = SimpleNamespace(owner_fields=("createur",))
    objet = SimpleNamespace(createur=gestionnaire)

    request = APIRequestFactory().get("/")
    request.user = gestionnaire
    assert permission.has_object_permission(request, view, objet) is True

    request.user = autre_etudiant
    assert permission.has_object_permission(request, view, objet) is False
