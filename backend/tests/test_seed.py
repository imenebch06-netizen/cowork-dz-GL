"""Tests de la commande de seed de démonstration (US-18)."""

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
