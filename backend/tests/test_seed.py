"""Tests de la commande de seed de démonstration (US-18)."""

from datetime import date, datetime
from datetime import timezone as dt_timezone
from decimal import Decimal
from io import StringIO

import pytest
from django.core.management import call_command
from django.db import connection

from accounts.models import RoleUtilisateur, User
from reservations.models import Reservation, StatutReservation
from salles.management.commands.seed import (
    COMPTES_DEMO,
    MOT_DE_PASSE_DEMO,
    RESERVATIONS_DEMO,
    SALLES_DEMO,
)
from salles.models import Equipement, ImageSalle, Salle


@pytest.mark.django_db
def test_commande_seed_cree_les_donnees_de_demonstration():
    call_command("seed", stdout=StringIO())

    assert User.objects.count() == len(COMPTES_DEMO)
    admin = User.objects.get(email="admin@dzcowork.dz")
    assert admin.role == RoleUtilisateur.ADMIN
    assert admin.is_staff and admin.is_superuser

    gestionnaire = User.objects.get(email="gestionnaire@dzcowork.dz")
    assert gestionnaire.role == RoleUtilisateur.GESTIONNAIRE
    assert not gestionnaire.is_staff

    etudiant = User.objects.get(email="etudiant@univ-bejaia.dz")
    assert etudiant.role == RoleUtilisateur.ETUDIANT
    assert etudiant.est_email_universitaire()
    assert etudiant.check_password(MOT_DE_PASSE_DEMO)

    client = User.objects.get(email="client@example.com")
    assert not client.est_email_universitaire()
    assert client.check_password(MOT_DE_PASSE_DEMO)

    assert Equipement.objects.count() == 21
    assert Salle.objects.filter(proprietaire=gestionnaire).count() == len(SALLES_DEMO)
    assert ImageSalle.objects.count() == len(SALLES_DEMO)

    reservations = Reservation.objects.order_by("debut")
    assert reservations.count() == len(RESERVATIONS_DEMO)
    assert reservations.filter(statut=StatutReservation.A_VENIR).count() == 2
    assert reservations.filter(statut=StatutReservation.TERMINEE).count() == 2
    assert reservations.filter(statut=StatutReservation.ANNULEE).count() == 1

    reservation_universitaire = reservations.filter(
        etudiant=etudiant,
        statut=StatutReservation.A_VENIR,
    ).get()
    assert reservation_universitaire.tarif_final is not None
    assert reservation_universitaire.montant_reduction > 0


@pytest.mark.django_db
def test_commande_seed_applique_les_majorations_tarifaires(monkeypatch):
    """Le seed applique les règles tarifaires unifiées (week-end et férié)."""
    maintenant = datetime(2027, 1, 4, 12, 0, tzinfo=dt_timezone.utc)
    monkeypatch.setattr("django.utils.timezone.now", lambda: maintenant)
    monkeypatch.setattr(
        "reservations.services.est_ferie",
        lambda valeur: valeur.date() == date(2027, 1, 1),
    )

    call_command("seed", stdout=StringIO())

    # Vendredi 1er janvier 2027 : férié + week-end, le férié prime (+30 %).
    reservation_ferie = Reservation.objects.get(
        etudiant__email="etudiant@univ-bejaia.dz",
        statut=StatutReservation.TERMINEE,
    )
    assert reservation_ferie.tarif_ferie_applique is True
    assert reservation_ferie.tarif_base == Decimal("650.00")
    assert reservation_ferie.montant_reduction == Decimal("195.00")
    assert reservation_ferie.tarif_final == Decimal("455.00")

    # Samedi 2 janvier 2027 : week-end algérien (+20 %).
    reservation_weekend = Reservation.objects.get(salle__nom="Box Révision Zellige")
    assert reservation_weekend.tarif_ferie_applique is True
    assert reservation_weekend.tarif_base == Decimal("288.00")
    assert reservation_weekend.montant_reduction == Decimal("43.20")
    assert reservation_weekend.tarif_final == Decimal("244.80")

    # Mercredi 30 décembre 2026 : jour ouvré, aucune majoration.
    reservation_normale = Reservation.objects.get(
        etudiant__email="client@example.com",
        salle__nom="Salle de réunion Atlas",
        statut=StatutReservation.TERMINEE,
    )
    assert reservation_normale.tarif_ferie_applique is False
    assert reservation_normale.tarif_final == Decimal("900.00")


@pytest.mark.django_db
def test_commande_seed_est_idempotente():
    call_command("seed", stdout=StringIO())

    def compter():
        return {
            "utilisateurs": User.objects.count(),
            "equipements": Equipement.objects.count(),
            "salles": Salle.objects.count(),
            "images": ImageSalle.objects.count(),
            "reservations": Reservation.objects.count(),
        }

    apres_premier_passage = compter()
    call_command("seed", stdout=StringIO())

    assert compter() == apres_premier_passage


@pytest.mark.django_db
@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="Contrainte d'exclusion PostgreSQL uniquement.",
)
def test_commande_seed_respecte_la_contrainte_anti_chevauchement():
    call_command("seed", stdout=StringIO())

    resume = Reservation.objects.filter(
        statut__in=[StatutReservation.A_VENIR, StatutReservation.EN_COURS]
    ).count()
    assert resume == 2
