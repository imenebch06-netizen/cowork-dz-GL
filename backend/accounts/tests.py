"""Tests d'authentification, de rôles et de permissions (US-01 à US-03)."""

from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from django.contrib.auth.models import AnonymousUser
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated
from rest_framework.response import Response
from rest_framework.test import APIClient, APIRequestFactory, force_authenticate
from rest_framework.views import APIView

from accounts.models import (
    DemandeGestionnaire,
    Experience,
    RoleUtilisateur,
    StatutDemande,
    User,
)
from accounts.permissions import (
    IsGestionnaire,
    IsGestionnaireOwner,
    IsOwner,
    IsOwnerOrGestionnaire,
    get_current_user,
    require_role,
)
from reservations.models import Reservation
from salles.models import Salle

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


# CRUD des utilisateurs (réservé au personnel d'administration)

USERS_URL = "/api/utilisateurs/"


@pytest.fixture
def staff():
    """Un membre du personnel non superutilisateur."""
    return User.objects.create_user(
        email="staff@example.dz",
        password=STRONG_PASSWORD,
        nom="Admin",
        prenom="Sam",
        role=RoleUtilisateur.GESTIONNAIRE,
        is_staff=True,
    )


@pytest.fixture
def superuser():
    """Un superutilisateur."""
    return User.objects.create_superuser(
        email="root@example.dz",
        password=STRONG_PASSWORD,
        nom="Root",
        prenom="Super",
    )


@pytest.fixture
def client_staff(staff):
    """Client DRF authentifié en tant que staff."""
    client = APIClient()
    client.force_authenticate(staff)
    return client


@pytest.fixture
def client_superuser(superuser):
    """Client DRF authentifié en tant que superutilisateur."""
    client = APIClient()
    client.force_authenticate(superuser)
    return client


def user_payload(**overrides):
    """Construit un corps de création d'utilisateur valide et surchargeable."""
    payload = {
        "email": "nouveau@example.dz",
        "password": STRONG_PASSWORD,
        "nom": "Nouveau",
        "prenom": "Compte",
        "role": RoleUtilisateur.ETUDIANT,
        "is_active": True,
    }
    payload.update(overrides)
    return payload


def test_users_list_requires_authentication(api_client):
    response = api_client.get(USERS_URL)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.parametrize(
    "role", [RoleUtilisateur.ETUDIANT, RoleUtilisateur.GESTIONNAIRE]
)
def test_users_list_forbidden_without_staff(api_client, etudiant, gestionnaire, role):
    user = etudiant if role == RoleUtilisateur.ETUDIANT else gestionnaire
    api_client.force_authenticate(user)

    response = api_client.get(USERS_URL)

    assert response.status_code == status.HTTP_403_FORBIDDEN


def test_staff_can_list_users(client_staff, etudiant, gestionnaire):
    response = client_staff.get(USERS_URL)

    assert response.status_code == status.HTTP_200_OK
    emails = [item["email"] for item in response.json()]
    assert etudiant.email in emails
    assert gestionnaire.email in emails
    assert "password" not in response.json()[0]
    assert "is_staff" in response.json()[0]


def test_staff_can_create_user_with_argon2_password(client_staff):
    response = client_staff.post(USERS_URL, user_payload(), format="json")

    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["email"] == "nouveau@example.dz"
    assert data["role"] == RoleUtilisateur.ETUDIANT
    assert "password" not in data

    user = User.objects.get(email="nouveau@example.dz")
    assert user.check_password(STRONG_PASSWORD)
    assert user.password.startswith("argon2")
    assert user.is_active is True


def test_create_user_rejects_case_insensitive_duplicate_email(client_staff, etudiant):
    response = client_staff.post(
        USERS_URL,
        user_payload(email="ETUDIANT@Example.DZ"),
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "email" in response.json()
    assert User.objects.count() == 2


def test_create_user_rejects_weak_password(client_staff):
    response = client_staff.post(
        USERS_URL, user_payload(password="12345678"), format="json"
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "password" in response.json()
    assert not User.objects.filter(email="nouveau@example.dz").exists()


def test_create_user_requires_password(client_staff):
    payload = user_payload()
    payload.pop("password")

    response = client_staff.post(USERS_URL, payload, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "password" in response.json()


def test_staff_can_update_role_and_deactivate_user(client_staff, etudiant):
    response = client_staff.patch(
        f"{USERS_URL}{etudiant.id}/",
        {"role": RoleUtilisateur.GESTIONNAIRE, "is_active": False},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.role == RoleUtilisateur.GESTIONNAIRE
    assert etudiant.is_active is False


def test_staff_can_reset_user_password(client_staff, etudiant):
    new_password = "NouveauMotDePasse!2026"

    response = client_staff.patch(
        f"{USERS_URL}{etudiant.id}/",
        {"password": new_password},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.check_password(new_password)
    assert etudiant.check_password(STRONG_PASSWORD) is False
    assert etudiant.password.startswith("argon2")


def test_staff_cannot_modify_superuser(client_staff, superuser):
    response = client_staff.patch(
        f"{USERS_URL}{superuser.id}/",
        {"nom": "Pirate"},
        format="json",
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN
    superuser.refresh_from_db()
    assert superuser.nom == "Root"


def test_superuser_can_modify_another_superuser(client_superuser, superuser):
    autre = User.objects.create_superuser(
        email="autre.root@example.dz",
        password=STRONG_PASSWORD,
        nom="Autre",
        prenom="Root",
    )

    response = client_superuser.patch(
        f"{USERS_URL}{autre.id}/",
        {"nom": "Modifie"},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    autre.refresh_from_db()
    assert autre.nom == "Modifie"


def test_cannot_deactivate_own_account(client_superuser, superuser):
    response = client_superuser.patch(
        f"{USERS_URL}{superuser.id}/",
        {"is_active": False},
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "detail" in response.json()


def test_cannot_delete_own_account(client_superuser, superuser):
    response = client_superuser.delete(f"{USERS_URL}{superuser.id}/")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert User.objects.filter(pk=superuser.pk).exists()


def test_staff_can_delete_user(client_staff, etudiant):
    response = client_staff.delete(f"{USERS_URL}{etudiant.id}/")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not User.objects.filter(pk=etudiant.pk).exists()


def test_staff_cannot_delete_superuser(client_staff, superuser):
    response = client_staff.delete(f"{USERS_URL}{superuser.id}/")

    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert User.objects.filter(pk=superuser.pk).exists()


def test_delete_user_with_salles_returns_conflict(client_staff, gestionnaire):
    Salle.objects.create(
        proprietaire=gestionnaire,
        nom="Salle occupée",
        capacite=4,
        tarif_horaire="500.00",
    )

    response = client_staff.delete(f"{USERS_URL}{gestionnaire.id}/")

    assert response.status_code == status.HTTP_409_CONFLICT
    assert "désactivez-le" in response.json()["detail"]
    assert User.objects.filter(pk=gestionnaire.pk).exists()


def test_staff_flag_is_not_writable_via_api(client_staff, etudiant):
    response = client_staff.patch(
        f"{USERS_URL}{etudiant.id}/",
        {"is_staff": True, "is_superuser": True},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.is_staff is False
    assert etudiant.is_superuser is False


def test_users_list_can_filter_by_role_and_search(client_staff, etudiant, gestionnaire):
    by_role = client_staff.get(f"{USERS_URL}?role=ETUDIANT")
    assert by_role.status_code == status.HTTP_200_OK
    assert [item["email"] for item in by_role.json()] == [etudiant.email]

    by_search = client_staff.get(f"{USERS_URL}?search=amine")
    assert by_search.status_code == status.HTTP_200_OK
    assert [item["email"] for item in by_search.json()] == [etudiant.email]


# Rôle ADMIN, fiche utilisateur et demandes de gestionnaire

DEMANDES_URL = "/api/demandes-gestionnaire/"
STATS_URL = "/api/administration/statistiques/"


@pytest.fixture
def admin():
    """Un administrateur applicatif (rôle ADMIN, sans is_staff)."""
    return User.objects.create_user(
        email="admin@example.dz",
        password=STRONG_PASSWORD,
        nom="Admin",
        prenom="App",
        role=RoleUtilisateur.ADMIN,
    )


@pytest.fixture
def client_admin(admin):
    """Client DRF authentifié en tant qu'administrateur."""
    client = APIClient()
    client.force_authenticate(admin)
    return client


@pytest.fixture
def client_etudiant(etudiant):
    """Client DRF authentifié en tant qu'étudiant."""
    client = APIClient()
    client.force_authenticate(etudiant)
    return client


def registre_pdf(name="registre.pdf"):
    """Fichier de registre de commerce valide pour les tests."""
    return SimpleUploadedFile(name, b"%PDF-1.4 contenu", content_type="application/pdf")


REGISTRE_CLOUDINARY_URL = "https://res.cloudinary.com/demo/raw/upload/v1/registre.pdf"


@pytest.fixture(autouse=True)
def cloudinary_registre(settings, monkeypatch):
    """Simule Cloudinary pour les dépôts de demandes sans appel réseau réel."""
    settings.CLOUDINARY_CLOUD_NAME = "demo"
    settings.CLOUDINARY_API_KEY = "cle-test"
    settings.CLOUDINARY_API_SECRET = "secret-test"
    upload = MagicMock(return_value={"secure_url": REGISTRE_CLOUDINARY_URL})
    monkeypatch.setattr("accounts.services.cloudinary.uploader.upload", upload)
    return upload


def test_admin_role_grants_user_management_access(client_admin):
    response = client_admin.get(USERS_URL)

    assert response.status_code == status.HTTP_200_OK


def test_staff_cannot_assign_admin_role(client_staff, etudiant):
    response = client_staff.patch(
        f"{USERS_URL}{etudiant.id}/",
        {"role": RoleUtilisateur.ADMIN},
        format="json",
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN
    etudiant.refresh_from_db()
    assert etudiant.role == RoleUtilisateur.ETUDIANT


def test_superuser_can_assign_admin_role(api_client, superuser, etudiant):
    api_client.force_authenticate(superuser)

    response = api_client.patch(
        f"{USERS_URL}{etudiant.id}/",
        {"role": RoleUtilisateur.ADMIN},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.role == RoleUtilisateur.ADMIN


def test_etudiant_cannot_read_another_user_detail(api_client, etudiant, gestionnaire):
    api_client.force_authenticate(etudiant)

    response = api_client.get(f"{USERS_URL}{gestionnaire.id}/")

    assert response.status_code == status.HTTP_403_FORBIDDEN


def test_user_detail_includes_stats_salles_and_reservations(
    client_admin, gestionnaire, etudiant
):
    salle = Salle.objects.create(
        proprietaire=gestionnaire,
        nom="Salle A",
        capacite=6,
        tarif_horaire="200.00",
    )
    debut = timezone.now() + timedelta(days=1)
    Reservation.objects.create(
        etudiant=etudiant,
        salle=salle,
        debut=debut,
        fin=debut + timedelta(hours=2),
    )

    response = client_admin.get(f"{USERS_URL}{gestionnaire.id}/")

    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["statistiques"]["salles"] == {
        "total": 1,
        "actives": 1,
        "inactives": 0,
    }
    assert data["salles"][0]["nom"] == "Salle A"
    assert data["statistiques"]["reservations"]["total"] == 1
    assert data["reservations_recentes"][0]["salle"]["nom"] == "Salle A"
    assert data["demande_gestionnaire"] is None


def test_etudiant_soumet_demande_gestionnaire(
    client_etudiant, etudiant, cloudinary_registre
):
    response = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )

    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["statut"] == StatutDemande.EN_ATTENTE
    assert data["utilisateur"]["email"] == etudiant.email
    assert data["registre_commerce"] == REGISTRE_CLOUDINARY_URL
    cloudinary_registre.assert_called_once()
    appel = cloudinary_registre.call_args
    assert appel.kwargs["folder"] == "dz-cowork/registres-commerce"
    assert appel.kwargs["resource_type"] == "raw"
    demande = DemandeGestionnaire.objects.get(utilisateur=etudiant)
    assert demande.registre_commerce == REGISTRE_CLOUDINARY_URL


def test_second_demande_en_attente_refusee(client_etudiant):
    payload = {"registre_commerce": registre_pdf()}
    assert (
        client_etudiant.post(DEMANDES_URL, payload, format="multipart").status_code
        == status.HTTP_201_CREATED
    )

    response = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf("autre.pdf")},
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "detail" in response.json()


def test_gestionnaire_ne_peut_pas_soumettre_de_demande(api_client, gestionnaire):
    api_client.force_authenticate(gestionnaire)

    response = api_client.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_registre_au_format_invalide_refuse(client_etudiant):
    fichier = SimpleUploadedFile("registre.txt", b"texte", content_type="text/plain")

    response = client_etudiant.post(
        DEMANDES_URL, {"registre_commerce": fichier}, format="multipart"
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "registre_commerce" in response.json()


def test_registre_refuse_si_cloudinary_non_configure(
    client_etudiant, settings, cloudinary_registre
):
    settings.CLOUDINARY_CLOUD_NAME = ""

    response = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )

    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert "detail" in response.json()
    assert not DemandeGestionnaire.objects.exists()
    cloudinary_registre.assert_not_called()


def test_registre_erreur_cloudinary_renvoie_503(client_etudiant, cloudinary_registre):
    cloudinary_registre.side_effect = RuntimeError("Cloudinary indisponible")

    response = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )

    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert "detail" in response.json()
    assert not DemandeGestionnaire.objects.exists()


def test_admin_approuve_demande_et_promeut_gestionnaire(
    client_admin, client_etudiant, admin, etudiant
):
    creation = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )
    demande_id = creation.json()["id"]

    response = client_admin.post(f"{DEMANDES_URL}{demande_id}/approuver/")

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.role == RoleUtilisateur.GESTIONNAIRE
    demande = DemandeGestionnaire.objects.get(pk=demande_id)
    assert demande.statut == StatutDemande.APPROUVEE
    assert demande.traite_par == admin
    assert demande.date_traitement is not None


def test_admin_refuse_demande_avec_motif(client_admin, client_etudiant, etudiant):
    creation = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )
    demande_id = creation.json()["id"]

    response = client_admin.post(
        f"{DEMANDES_URL}{demande_id}/refuser/",
        {"motif_refus": "Document illisible."},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    etudiant.refresh_from_db()
    assert etudiant.role == RoleUtilisateur.ETUDIANT
    demande = DemandeGestionnaire.objects.get(pk=demande_id)
    assert demande.statut == StatutDemande.REFUSEE
    assert demande.motif_refus == "Document illisible."


def test_refus_sans_motif_refuse(client_admin, client_etudiant):
    creation = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )
    demande_id = creation.json()["id"]

    response = client_admin.post(f"{DEMANDES_URL}{demande_id}/refuser/", {})

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_etudiant_ne_peut_pas_approuver_une_demande(client_etudiant):
    creation = client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )
    demande_id = creation.json()["id"]

    response = client_etudiant.post(f"{DEMANDES_URL}{demande_id}/approuver/")

    assert response.status_code == status.HTTP_403_FORBIDDEN


def test_liste_demandes_limitee_a_l_utilisateur(
    client_admin, client_etudiant, etudiant, autre_etudiant
):
    client_etudiant.post(
        DEMANDES_URL,
        {"registre_commerce": registre_pdf()},
        format="multipart",
    )
    DemandeGestionnaire.objects.create(
        utilisateur=autre_etudiant,
        registre_commerce=REGISTRE_CLOUDINARY_URL,
    )

    siennes = client_etudiant.get(DEMANDES_URL)
    assert siennes.status_code == status.HTTP_200_OK
    assert [item["utilisateur"]["email"] for item in siennes.json()] == [etudiant.email]

    toutes = client_admin.get(DEMANDES_URL)
    assert toutes.status_code == status.HTTP_200_OK
    assert len(toutes.json()) == 2


def test_statistiques_administration(client_admin, admin, etudiant, gestionnaire):
    DemandeGestionnaire.objects.create(
        utilisateur=etudiant,
        registre_commerce=REGISTRE_CLOUDINARY_URL,
    )

    response = client_admin.get(STATS_URL)

    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["utilisateurs"]["total"] == User.objects.count()
    assert data["utilisateurs"]["admins"] >= 1
    assert data["demandes_gestionnaire"]["en_attente"] == 1
    assert set(data["salles"]) == {"total", "actives", "inactives"}


def test_statistiques_forbidden_for_etudiant(api_client, etudiant):
    api_client.force_authenticate(etudiant)

    response = api_client.get(STATS_URL)

    assert response.status_code == status.HTTP_403_FORBIDDEN


# Profil personnel et expériences structurées

EXPERIENCES_URL = "/api/experiences/"


def test_patch_me_updates_profile_fields_for_all_roles(
    api_client, etudiant, gestionnaire, admin
):
    for utilisateur in (etudiant, gestionnaire, admin):
        role_initial = utilisateur.role
        is_staff_initial = utilisateur.is_staff
        api_client.force_authenticate(utilisateur)
        response = api_client.patch(
            ME_URL,
            {
                "occupation": "Étudiant en informatique",
                "adresse": "12 rue des Oliviers, Alger",
                "telephone": "+213 555 00 00 00",
                "age": 22,
                "etudes": "Université des Sciences et de la Technologie",
                "role": RoleUtilisateur.GESTIONNAIRE,
                "is_staff": True,
            },
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["occupation"] == "Étudiant en informatique"
        assert data["adresse"] == "12 rue des Oliviers, Alger"
        assert data["telephone"] == "+213 555 00 00 00"
        assert data["age"] == 22
        assert data["etudes"] == "Université des Sciences et de la Technologie"
        assert data["role"] == role_initial
        assert data["is_staff"] == is_staff_initial

        utilisateur.refresh_from_db()
        assert utilisateur.occupation == "Étudiant en informatique"
        assert utilisateur.role == role_initial
        assert utilisateur.is_staff == is_staff_initial


def test_patch_me_rejects_duplicate_email(client_etudiant, gestionnaire):
    response = client_etudiant.patch(
        ME_URL,
        {"email": "GESTIONNAIRE@example.dz"},
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "email" in response.json()
    assert User.objects.get(pk=gestionnaire.pk).email == "gestionnaire@example.dz"


def test_patch_me_requires_authentication(api_client):
    response = api_client.patch(
        ME_URL,
        {"occupation": "Test"},
        format="json",
    )
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


def test_experience_crud_is_scoped_to_authenticated_user(
    client_etudiant, client_admin, etudiant, autre_etudiant
):
    creation = client_etudiant.post(
        EXPERIENCES_URL,
        {
            "poste": "Développeur stagiaire",
            "entreprise": "Tech DZ",
            "date_debut": "2025-06-01",
            "date_fin": "2025-08-31",
            "description": "Application web interne.",
        },
        format="json",
    )
    assert creation.status_code == status.HTTP_201_CREATED
    experience_id = creation.json()["id"]
    assert creation.json()["poste"] == "Développeur stagiaire"
    assert Experience.objects.filter(utilisateur=etudiant).count() == 1

    client_admin.force_authenticate(autre_etudiant)
    autres = client_admin.get(EXPERIENCES_URL)
    assert autres.status_code == status.HTTP_200_OK
    assert autres.json() == []
    assert (
        client_admin.patch(
            f"{EXPERIENCES_URL}{experience_id}/",
            {"poste": "Piratage"},
            format="json",
        ).status_code
        == status.HTTP_404_NOT_FOUND
    )

    modification = client_etudiant.patch(
        f"{EXPERIENCES_URL}{experience_id}/",
        {"date_fin": None, "poste": "Développeur junior"},
        format="json",
    )
    assert modification.status_code == status.HTTP_200_OK
    assert modification.json()["poste"] == "Développeur junior"
    assert modification.json()["date_fin"] is None

    suppression = client_etudiant.delete(f"{EXPERIENCES_URL}{experience_id}/")
    assert suppression.status_code == status.HTTP_204_NO_CONTENT
    assert Experience.objects.count() == 0


def test_experience_rejects_end_date_before_start(client_etudiant):
    response = client_etudiant.post(
        EXPERIENCES_URL,
        {
            "poste": "Assistant",
            "entreprise": "Cabinet",
            "date_debut": "2025-09-01",
            "date_fin": "2025-08-01",
        },
        format="json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "date_fin" in response.json()


def test_admin_detail_includes_profile_and_experiences(
    client_admin, client_etudiant, etudiant
):
    etudiant.occupation = "Designer"
    etudiant.adresse = "Oran"
    etudiant.telephone = "0555000000"
    etudiant.age = 21
    etudiant.etudes = "École des Beaux-Arts"
    etudiant.save()
    Experience.objects.create(
        utilisateur=etudiant,
        poste="Graphiste",
        entreprise="Studio Oran",
        date_debut="2025-01-01",
    )

    response = client_admin.get(f"{USERS_URL}{etudiant.id}/")

    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["occupation"] == "Designer"
    assert data["adresse"] == "Oran"
    assert data["telephone"] == "0555000000"
    assert data["age"] == 21
    assert data["etudes"] == "École des Beaux-Arts"
    assert data["experiences"][0]["poste"] == "Graphiste"
    assert data["experiences"][0]["entreprise"] == "Studio Oran"
