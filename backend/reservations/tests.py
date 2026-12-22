"""Tests du modèle Réservation et de la contrainte d'exclusion PostgreSQL."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection, transaction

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
