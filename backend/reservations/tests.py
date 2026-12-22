"""Tests du modèle Réservation et de la contrainte d'exclusion PostgreSQL."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection, transaction
from rest_framework.test import APIClient

from accounts.models import RoleUtilisateur
from reservations.models import Reservation, StatutReservation
from salles.models import Salle

DEBUT = datetime(2026, 12, 24, 9, 0, tzinfo=timezone.utc)


def creer_salle(proprietaire):
    """Crée une salle minimale pour les tests."""
    return Salle.objects.create(
        proprietaire=proprietaire,
        nom="Salle test",
        capacite=4,
        tarif_horaire=Decimal("10.00"),
    )


def creer_reservation(utilisateur, salle, *, debut, fin, statut=None):
    """Crée une réservation minimale pour les tests."""
    kwargs = {
        "etudiant": utilisateur,
        "salle": salle,
        "debut": debut,
        "fin": fin,
    }
    if statut is not None:
        kwargs["statut"] = statut
    return Reservation.objects.create(**kwargs)


@pytest.mark.django_db
def test_statuts_actifs():
    """Seuls A_VENIR et EN_COURS occupent une salle et comptent au quota."""
    assert set(Reservation.STATUTS_ACTIFS) == {
        StatutReservation.A_VENIR,
        StatutReservation.EN_COURS,
    }
    for statut in (StatutReservation.A_VENIR, StatutReservation.EN_COURS):
        assert Reservation(statut=statut).est_active is True
    for statut in (StatutReservation.TERMINEE, StatutReservation.ANNULEE):
        assert Reservation(statut=statut).est_active is False


@pytest.mark.django_db
def test_check_fin_apres_debut():
    """La base refuse une plage horaire dont la fin précède le début."""
    utilisateur = get_user_model().objects.create_user(
        email="etudiant.check@example.com", password="mot-de-passe-teste"
    )
    salle = creer_salle(utilisateur)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            creer_reservation(
                utilisateur,
                salle,
                debut=DEBUT,
                fin=DEBUT - timedelta(hours=1),
            )


@pytest.mark.django_db
@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="La contrainte EXCLUDE USING GIST est spécifique à PostgreSQL.",
)
def test_exclusion_chevauchement_actif():
    """Deux réservations actives qui se croisent sont refusées par la base."""
    utilisateur = get_user_model().objects.create_user(
        email="etudiant.chevauchement@example.com", password="mot-de-passe-teste"
    )
    salle = creer_salle(utilisateur)
    creer_reservation(
        utilisateur,
        salle,
        debut=DEBUT,
        fin=DEBUT + timedelta(hours=2),
    )

    with pytest.raises(IntegrityError, match="reservation_no_overlap_active"):
        with transaction.atomic():
            creer_reservation(
                utilisateur,
                salle,
                debut=DEBUT + timedelta(hours=1),
                fin=DEBUT + timedelta(hours=3),
            )


@pytest.mark.django_db
@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="La contrainte EXCLUDE USING GIST est spécifique à PostgreSQL.",
)
def test_exclusion_contigue_et_inactive_autorisees():
    """Un créneau contigu [) ou une réservation annulée ne bloque pas."""
    utilisateur = get_user_model().objects.create_user(
        email="etudiant.contigu@example.com", password="mot-de-passe-teste"
    )
    salle = creer_salle(utilisateur)
    creer_reservation(
        utilisateur,
        salle,
        debut=DEBUT,
        fin=DEBUT + timedelta(hours=2),
        statut=StatutReservation.ANNULEE,
    )
    creer_reservation(
        utilisateur,
        salle,
        debut=DEBUT + timedelta(hours=2),
        fin=DEBUT + timedelta(hours=3),
    )
    assert Reservation.objects.filter(salle=salle).count() == 2


# API de consultation des réservations


def creer_utilisateur(email, role=RoleUtilisateur.ETUDIANT):
    """Crée un utilisateur minimal pour les tests d'API."""
    return get_user_model().objects.create_user(
        email=email, password="mot-de-passe-teste", role=role
    )


@pytest.mark.django_db
def test_api_reservations_exige_authentification():
    assert APIClient().get("/api/reservations/").status_code == 401


@pytest.mark.django_db
def test_api_etudiant_ne_voit_que_ses_reservations():
    gestionnaire = creer_utilisateur(
        "gest.api@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.api@example.com")
    autre = creer_utilisateur("autre.api@example.com")
    salle = creer_salle(gestionnaire)
    sienne = creer_reservation(
        etudiant, salle, debut=DEBUT, fin=DEBUT + timedelta(hours=1)
    )
    autre_reservation = creer_reservation(
        autre,
        salle,
        debut=DEBUT + timedelta(hours=2),
        fin=DEBUT + timedelta(hours=3),
    )

    client = APIClient()
    client.force_authenticate(etudiant)

    data = client.get("/api/reservations/").json()
    assert [item["id"] for item in data] == [str(sienne.id)]
    assert data[0]["salle"]["nom"] == "Salle test"
    assert data[0]["statut_display"] == "À venir"
    assert client.get(f"/api/reservations/{autre_reservation.id}/").status_code == 404


@pytest.mark.django_db
def test_api_gestionnaire_voit_les_reservations_de_ses_salles():
    gestionnaire = creer_utilisateur(
        "gest.proprio@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    autre_gestionnaire = creer_utilisateur(
        "gest.autre@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.gest@example.com")
    salle = creer_salle(gestionnaire)
    autre_salle = creer_salle(autre_gestionnaire)
    attendue = creer_reservation(
        etudiant, salle, debut=DEBUT, fin=DEBUT + timedelta(hours=1)
    )
    creer_reservation(
        etudiant,
        autre_salle,
        debut=DEBUT + timedelta(hours=2),
        fin=DEBUT + timedelta(hours=3),
    )

    client = APIClient()
    client.force_authenticate(gestionnaire)

    data = client.get("/api/reservations/").json()
    assert [item["id"] for item in data] == [str(attendue.id)]


@pytest.mark.django_db
def test_api_admin_voit_toutes_les_reservations():
    admin = creer_utilisateur("admin.api@example.com", RoleUtilisateur.ADMIN)
    gestionnaire = creer_utilisateur(
        "gest.admin@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.admin@example.com")
    salle = creer_salle(gestionnaire)
    creer_reservation(etudiant, salle, debut=DEBUT, fin=DEBUT + timedelta(hours=1))
    creer_reservation(
        etudiant,
        salle,
        debut=DEBUT + timedelta(hours=2),
        fin=DEBUT + timedelta(hours=3),
    )

    client = APIClient()
    client.force_authenticate(admin)

    assert len(client.get("/api/reservations/").json()) == 2


@pytest.mark.django_db
def test_api_mes_reservations_et_filtre_par_statut():
    gestionnaire = creer_utilisateur(
        "gest.mes@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.mes@example.com")
    salle = creer_salle(gestionnaire)
    creer_reservation(
        etudiant,
        salle,
        debut=DEBUT,
        fin=DEBUT + timedelta(hours=1),
        statut=StatutReservation.A_VENIR,
    )
    terminee = creer_reservation(
        etudiant,
        salle,
        debut=DEBUT + timedelta(hours=4),
        fin=DEBUT + timedelta(hours=5),
        statut=StatutReservation.TERMINEE,
    )

    client = APIClient()
    client.force_authenticate(etudiant)

    assert len(client.get("/api/reservations/mes-reservations/").json()) == 2
    filtrees = client.get("/api/reservations/mes-reservations/?statut=TERMINEE").json()
    assert [item["id"] for item in filtrees] == [str(terminee.id)]
