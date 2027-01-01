"""Tests du modèle Réservation et de la contrainte d'exclusion PostgreSQL."""

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, connection, transaction
from drf_spectacular.generators import SchemaGenerator
from rest_framework.test import APIClient

from accounts.models import RoleUtilisateur
from reservations.models import Reservation, StatutReservation
from reservations.services import ALGERIA_TZ
from salles.jours_feries import est_ferie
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


def creer_reservation(utilisateur, salle, *, debut, fin, statut=None, **extra):
    """Crée une réservation minimale pour les tests."""
    kwargs = {
        "etudiant": utilisateur,
        "salle": salle,
        "debut": debut,
        "fin": fin,
        **extra,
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
    futur = datetime.now(timezone.utc) + timedelta(days=30)
    sienne = creer_reservation(
        etudiant, salle, debut=futur, fin=futur + timedelta(hours=1)
    )
    autre_reservation = creer_reservation(
        autre,
        salle,
        debut=futur + timedelta(hours=2),
        fin=futur + timedelta(hours=3),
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
    futur = datetime.now(timezone.utc) + timedelta(days=30)
    creer_reservation(
        etudiant,
        salle,
        debut=futur,
        fin=futur + timedelta(hours=1),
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


# Création de réservation et aperçu tarifaire (US-14)


def creneau_futur(*, jours=2, heure=14, duree_heures=2):
    """Retourne un créneau ISO futur en heure locale algérienne (UTC+1)."""
    jour = datetime.now(ALGERIA_TZ).date() + timedelta(days=jours)
    debut = datetime.combine(
        jour, datetime.min.time().replace(hour=heure), tzinfo=ALGERIA_TZ
    )
    return debut, debut + timedelta(hours=duree_heures)


def creneau_ouvre(*, heure=14, duree_heures=2):
    """Créneau futur hors week-end algérien et hors jours fériés (tarif normal)."""
    jour = datetime.now(ALGERIA_TZ).date() + timedelta(days=2)
    while jour.weekday() in (4, 5) or est_ferie(jour):
        jour += timedelta(days=1)
    debut = datetime.combine(
        jour, datetime.min.time().replace(hour=heure), tzinfo=ALGERIA_TZ
    )
    return debut, debut + timedelta(hours=duree_heures)


def payload_creation(salle, debut, fin):
    return {"salle": str(salle.id), "debut": debut.isoformat(), "fin": fin.isoformat()}


@pytest.mark.django_db
def test_api_creation_reservation_exige_authentification():
    gestionnaire = creer_utilisateur(
        "gest.post@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    salle = creer_salle(gestionnaire)
    debut, fin = creneau_futur()

    reponse = APIClient().post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 401
    assert Reservation.objects.count() == 0


@pytest.mark.django_db
def test_api_creation_reservation_calcule_le_tarif(calendrier_jours_feries_local):
    gestionnaire = creer_utilisateur(
        "gest.creer@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.creer@example.com")
    salle = creer_salle(gestionnaire)
    # Créneau en semaine hors férié : tarif normal, sans majoration.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    debut, fin = creneau_ouvre()

    client = APIClient()
    client.force_authenticate(etudiant)
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )

    assert reponse.status_code == 201
    data = reponse.json()
    assert data["statut"] == StatutReservation.A_VENIR
    assert data["etudiant_email"] == etudiant.email
    assert data["salle"]["nom"] == salle.nom
    assert data["duree_minutes"] == 120
    assert data["tarif_base"] == "20.00"
    assert data["montant_reduction"] == "0.00"
    assert data["tarif_final"] == "20.00"
    assert Reservation.objects.get(pk=data["id"]).etudiant == etudiant


@pytest.mark.django_db
def test_api_creation_reduction_heures_creuses_et_email_universitaire(
    calendrier_jours_feries_local,
):
    gestionnaire = creer_utilisateur(
        "gest.reduction@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.reduction@example.com")
    universitaire = creer_utilisateur("etu.reduction@univ-alger.dz")
    salle = creer_salle(gestionnaire)
    # Créneaux en semaine hors férié : seule la réduction de 30 % s'applique.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    debut, fin = creneau_ouvre(heure=9, duree_heures=2)

    client = APIClient()
    client.force_authenticate(etudiant)
    creneaux = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert creneaux.status_code == 201
    assert creneaux.json()["montant_reduction"] == "6.00"
    assert creneaux.json()["tarif_final"] == "14.00"

    # email universitaire : -30 % sur un créneau hors heures creuses
    debut, fin = creneau_ouvre(heure=14, duree_heures=2)
    client.force_authenticate(universitaire)
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 201
    assert reponse.json()["montant_reduction"] == "6.00"
    assert reponse.json()["tarif_final"] == "14.00"


@pytest.mark.django_db
def test_api_chevauchement_renvoie_409_propre():
    """Le test d'intégration chevauchement → 409 (docs/uml/sequence.md)."""
    gestionnaire = creer_utilisateur(
        "gest.conflit@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.conflit@example.com")
    autre = creer_utilisateur("etu.conflit2@example.com")
    salle = creer_salle(gestionnaire)
    # Le chevauchement ne dépend pas du calendrier : on neutralise les jours fériés.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    debut, fin = creneau_futur()

    client = APIClient()
    client.force_authenticate(etudiant)
    premiere = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert premiere.status_code == 201

    # Même salle, créneau qui se croise : 409 avec message métier en français
    client.force_authenticate(autre)
    conflit = client.post(
        "/api/reservations/",
        payload_creation(salle, debut + timedelta(hours=1), fin + timedelta(hours=1)),
        format="json",
    )
    assert conflit.status_code == 409
    assert conflit.json()["detail"] == "Cette salle est déjà réservée sur ce créneau."
    assert Reservation.objects.count() == 1

    # Un créneau contigu [) reste autorisé
    contigu = client.post(
        "/api/reservations/",
        payload_creation(salle, fin, fin + timedelta(hours=1)),
        format="json",
    )
    assert contigu.status_code == 201


@pytest.mark.django_db
def test_api_quota_deux_reservations_actives():
    gestionnaire = creer_utilisateur(
        "gest.quota@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.quota@example.com")
    salle = creer_salle(gestionnaire)
    # Le quota ne dépend pas du calendrier : on neutralise les jours fériés.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])

    client = APIClient()
    client.force_authenticate(etudiant)
    for jours in (2, 3):
        debut, fin = creneau_futur(jours=jours)
        assert (
            client.post(
                "/api/reservations/", payload_creation(salle, debut, fin), format="json"
            ).status_code
            == 201
        )

    debut, fin = creneau_futur(jours=4)
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 400
    assert "Limite de 2 réservations actives atteinte" in reponse.json()["detail"]

    # Une réservation annulée libère une place dans le quota
    Reservation.objects.filter(etudiant=etudiant).update(
        statut=StatutReservation.ANNULEE
    )
    assert (
        client.post(
            "/api/reservations/", payload_creation(salle, debut, fin), format="json"
        ).status_code
        == 201
    )


@pytest.mark.django_db
def test_api_creation_refuse_creneau_invalide_ou_salle_inactive():
    gestionnaire = creer_utilisateur(
        "gest.invalide@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.invalide@example.com")
    salle = creer_salle(gestionnaire)
    client = APIClient()
    client.force_authenticate(etudiant)

    # Créneau dans le passé
    passe = datetime.now(ALGERIA_TZ) - timedelta(hours=2)
    reponse = client.post(
        "/api/reservations/",
        payload_creation(salle, passe, passe + timedelta(hours=1)),
        format="json",
    )
    assert reponse.status_code == 400

    # Fin avant début (validation serializer)
    debut, fin = creneau_futur()
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, fin, debut), format="json"
    )
    assert reponse.status_code == 400
    assert "fin" in reponse.json()

    # Hors horaires d'ouverture (08:00 - 20:00)
    reponse = client.post(
        "/api/reservations/",
        payload_creation(salle, debut, debut + timedelta(hours=12)),
        format="json",
    )
    assert reponse.status_code == 400

    # Salle inactive
    salle.est_active = False
    salle.save(update_fields=["est_active"])
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 400
    assert Reservation.objects.count() == 0


@pytest.fixture
def calendrier_jours_feries_local(monkeypatch):
    """Calendrier de repli de ``salles``, sans appel réseau ni cache résiduel."""
    cache.clear()
    monkeypatch.setattr(
        "salles.jours_feries.recuperer_jours_feries_api", lambda _annee: []
    )
    yield
    cache.clear()


@pytest.mark.django_db
def test_api_creation_refuse_jour_ferie(calendrier_jours_feries_local):
    gestionnaire = creer_utilisateur(
        "gest.ferie@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.ferie@example.com")
    salle = creer_salle(gestionnaire)
    client = APIClient()
    client.force_authenticate(etudiant)

    annee = datetime.now(ALGERIA_TZ).year
    jour = date(annee, 7, 5)
    if jour <= datetime.now(ALGERIA_TZ).date():
        jour = date(annee + 1, 7, 5)
    debut = datetime.combine(jour, time(14), tzinfo=ALGERIA_TZ)
    fin = debut + timedelta(hours=2)

    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 400
    assert reponse.json()["detail"] == "Réservation impossible un jour férié."
    assert Reservation.objects.count() == 0

    # Une salle ouverte les jours fériés reste réservable.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    assert (
        client.post(
            "/api/reservations/", payload_creation(salle, debut, fin), format="json"
        ).status_code
        == 201
    )


@pytest.mark.django_db
def test_api_creation_refuse_fete_religieuse_estimee(calendrier_jours_feries_local):
    """Les fêtes mobiles du calendrier de ``salles`` bloquent la création."""
    gestionnaire = creer_utilisateur(
        "gest.ferie.mobile@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.ferie.mobile@example.com")
    salle = creer_salle(gestionnaire)
    client = APIClient()
    client.force_authenticate(etudiant)

    # Aïd el-Fitr 2027 (date estimée du calendrier local).
    debut = datetime(2027, 3, 10, 14, 0, tzinfo=ALGERIA_TZ)
    fin = debut + timedelta(hours=2)

    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 400
    assert reponse.json()["detail"] == "Réservation impossible un jour férié."
    assert Reservation.objects.count() == 0


@pytest.mark.django_db
def test_tarif_ferie_suit_le_calendrier_de_salles(calendrier_jours_feries_local):
    """Le flag tarifaire suit les jours fériés du calendrier de ``salles``."""
    gestionnaire = creer_utilisateur(
        "gest.tarif.ferie@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.tarif.ferie@example.com")
    salle = creer_salle(gestionnaire)
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    client = APIClient()
    client.force_authenticate(etudiant)

    # Aïd el-Fitr 2027 (fête estimée), salle ouverte les jours fériés.
    debut = datetime(2027, 3, 10, 14, 0, tzinfo=ALGERIA_TZ)
    fin = debut + timedelta(hours=2)
    reponse = client.post(
        "/api/reservations/", payload_creation(salle, debut, fin), format="json"
    )
    assert reponse.status_code == 201
    assert Reservation.objects.get().tarif_ferie_applique is True

    # Jeudi ouvré : ni férié ni week-end.
    debut_ouvre = datetime(2027, 3, 18, 14, 0, tzinfo=ALGERIA_TZ)
    apercu = client.get(
        "/api/reservations/apercu-tarif/",
        payload_creation(salle, debut_ouvre, debut_ouvre + timedelta(hours=2)),
    )
    assert apercu.status_code == 200
    assert apercu.json()["tarif_ferie_applique"] is False


@pytest.mark.django_db
def test_tarif_weekend_algerien_vendredi_samedi(calendrier_jours_feries_local):
    """Le week-end tarifaire est vendredi-samedi, pas samedi-dimanche."""
    gestionnaire = creer_utilisateur(
        "gest.tarif.weekend@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.tarif.weekend@example.com")
    salle = creer_salle(gestionnaire)
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    client = APIClient()
    client.force_authenticate(etudiant)

    def flag_tarif(jour):
        debut = datetime.combine(jour, time(14), tzinfo=ALGERIA_TZ)
        reponse = client.get(
            "/api/reservations/apercu-tarif/",
            payload_creation(salle, debut, debut + timedelta(hours=2)),
        )
        assert reponse.status_code == 200
        return reponse.json()["tarif_ferie_applique"]

    assert flag_tarif(date(2027, 1, 8)) is True  # vendredi
    assert flag_tarif(date(2027, 1, 9)) is True  # samedi
    assert flag_tarif(date(2027, 1, 10)) is False  # dimanche


@pytest.mark.django_db
def test_api_apercu_tarif_sans_ecriture(calendrier_jours_feries_local):
    gestionnaire = creer_utilisateur(
        "gest.apercu@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.apercu@example.com")
    salle = creer_salle(gestionnaire)
    # Créneau en semaine hors férié : tarif normal sans majoration.
    salle.fermee_jours_feries = False
    salle.save(update_fields=["fermee_jours_feries"])
    debut, fin = creneau_ouvre(heure=9, duree_heures=2)
    params = payload_creation(salle, debut, fin)

    assert APIClient().get("/api/reservations/apercu-tarif/", params).status_code == 401

    client = APIClient()
    client.force_authenticate(etudiant)
    reponse = client.get("/api/reservations/apercu-tarif/", params)
    assert reponse.status_code == 200
    assert reponse.json()["tarif_final"] == "14.00"
    assert reponse.json()["duree_minutes"] == 120
    assert Reservation.objects.count() == 0


# Annulation de réservation (US-15)


@pytest.mark.django_db
def test_api_annulation_reservation_par_proprietaire():
    gestionnaire = creer_utilisateur(
        "gest.annul@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.annul@example.com")
    salle = creer_salle(gestionnaire)
    reservation = creer_reservation(
        etudiant,
        salle,
        debut=DEBUT + timedelta(days=30),
        fin=DEBUT + timedelta(days=30, hours=1),
        statut=StatutReservation.A_VENIR,
    )

    client = APIClient()
    client.force_authenticate(etudiant)
    reponse = client.post(f"/api/reservations/{reservation.id}/annuler/")

    assert reponse.status_code == 200
    assert reponse.json()["statut"] == StatutReservation.ANNULEE
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.ANNULEE


@pytest.mark.django_db
def test_api_annulation_exige_authentification():
    gestionnaire = creer_utilisateur(
        "gest.annul.auth@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.annul.auth@example.com")
    salle = creer_salle(gestionnaire)
    reservation = creer_reservation(
        etudiant,
        salle,
        debut=DEBUT + timedelta(days=31),
        fin=DEBUT + timedelta(days=31, hours=1),
    )

    reponse = APIClient().post(f"/api/reservations/{reservation.id}/annuler/")
    assert reponse.status_code == 401
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.A_VENIR


@pytest.mark.django_db
def test_api_annulation_refusee_si_pas_proprietaire():
    gestionnaire = creer_utilisateur(
        "gest.annul.other@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    proprietaire = creer_utilisateur("etu.annul.owner@example.com")
    autre = creer_utilisateur("etu.annul.other@example.com")
    salle = creer_salle(gestionnaire)
    reservation = creer_reservation(
        proprietaire,
        salle,
        debut=DEBUT + timedelta(days=32),
        fin=DEBUT + timedelta(days=32, hours=1),
    )

    client = APIClient()
    client.force_authenticate(autre)
    reponse = client.post(f"/api/reservations/{reservation.id}/annuler/")

    assert reponse.status_code == 403
    assert (
        reponse.json()["detail"]
        == "Vous ne pouvez annuler que vos propres réservations."
    )
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.A_VENIR


@pytest.mark.django_db
def test_api_gestionnaire_annule_sa_propre_reservation_sur_salle_dautrui():
    """Un gestionnaire peut annuler sa réservation, même hors de ses salles."""
    proprietaire_salle = creer_utilisateur(
        "gest.annul.salle@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    gestionnaire_client = creer_utilisateur(
        "gest.annul.client@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    salle = creer_salle(proprietaire_salle)
    reservation = creer_reservation(
        gestionnaire_client,
        salle,
        debut=DEBUT + timedelta(days=34),
        fin=DEBUT + timedelta(days=34, hours=1),
    )

    client = APIClient()
    client.force_authenticate(gestionnaire_client)
    assert client.get("/api/reservations/mes-reservations/").json()[0]["id"] == str(
        reservation.id
    )
    reponse = client.post(f"/api/reservations/{reservation.id}/annuler/")

    assert reponse.status_code == 200
    assert reponse.json()["statut"] == StatutReservation.ANNULEE
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.ANNULEE


@pytest.mark.django_db
def test_api_annulation_refusee_si_statut_non_annulable():
    gestionnaire = creer_utilisateur(
        "gest.annul.statut@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.annul.statut@example.com")
    salle = creer_salle(gestionnaire)
    reservation = creer_reservation(
        etudiant,
        salle,
        debut=DEBUT + timedelta(days=33),
        fin=DEBUT + timedelta(days=33, hours=1),
        statut=StatutReservation.TERMINEE,
    )

    client = APIClient()
    client.force_authenticate(etudiant)
    reponse = client.post(f"/api/reservations/{reservation.id}/annuler/")

    assert reponse.status_code == 400
    assert (
        reponse.json()["detail"] == "Seule une réservation à venir peut être annulée."
    )
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.TERMINEE


# Synchronisation des statuts des créneaux passés (US-15)


@pytest.mark.django_db
def test_api_reservation_passee_devient_terminee_et_n_est_plus_annulable():
    gestionnaire = creer_utilisateur(
        "gest.statut.passe@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.statut.passe@example.com")
    salle = creer_salle(gestionnaire)
    passe = datetime.now(timezone.utc) - timedelta(hours=3)
    reservation = creer_reservation(
        etudiant, salle, debut=passe, fin=passe + timedelta(hours=2)
    )

    client = APIClient()
    client.force_authenticate(etudiant)
    data = client.get("/api/reservations/mes-reservations/").json()
    assert data[0]["statut"] == StatutReservation.TERMINEE
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.TERMINEE

    reponse = client.post(f"/api/reservations/{reservation.id}/annuler/")
    assert reponse.status_code == 400
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.TERMINEE


@pytest.mark.django_db
def test_api_reservation_en_cours_devient_en_cours():
    gestionnaire = creer_utilisateur(
        "gest.statut.cours@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.statut.cours@example.com")
    salle = creer_salle(gestionnaire)
    debut = datetime.now(timezone.utc) - timedelta(minutes=30)
    reservation = creer_reservation(
        etudiant, salle, debut=debut, fin=debut + timedelta(hours=2)
    )

    client = APIClient()
    client.force_authenticate(etudiant)
    data = client.get("/api/reservations/").json()
    assert data[0]["statut"] == StatutReservation.EN_COURS
    reservation.refresh_from_db()
    assert reservation.statut == StatutReservation.EN_COURS


# Tableau de bord global des réservations (US-16)


@pytest.mark.django_db
def test_api_tableau_bord_exige_authentification_et_refuse_etudiant():
    assert APIClient().get("/api/reservations/tableau-de-bord/").status_code == 401

    etudiant = creer_utilisateur("etu.bord@example.com")
    client = APIClient()
    client.force_authenticate(etudiant)
    reponse = client.get("/api/reservations/tableau-de-bord/")
    assert reponse.status_code == 403
    assert (
        reponse.json()["detail"]
        == "Le tableau de bord des réservations est réservé aux gestionnaires."
    )


@pytest.mark.django_db
def test_api_tableau_bord_gestionnaire_agrege_uniquement_ses_salles():
    gestionnaire = creer_utilisateur(
        "gest.bord@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    autre_gestionnaire = creer_utilisateur(
        "gest.bord.autre@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.bord.proprio@example.com")
    salle = creer_salle(gestionnaire)
    autre_salle = creer_salle(autre_gestionnaire)
    futur = datetime.now(timezone.utc) + timedelta(days=30)

    creer_reservation(
        etudiant,
        salle,
        debut=futur,
        fin=futur + timedelta(hours=1),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("20.00"),
    )
    creer_reservation(
        etudiant,
        salle,
        debut=futur + timedelta(hours=2),
        fin=futur + timedelta(hours=3),
        statut=StatutReservation.EN_COURS,
        tarif_final=Decimal("15.00"),
    )
    creer_reservation(
        etudiant,
        salle,
        debut=futur + timedelta(hours=4),
        fin=futur + timedelta(hours=5),
        statut=StatutReservation.TERMINEE,
        tarif_final=Decimal("12.50"),
    )
    creer_reservation(
        etudiant,
        salle,
        debut=futur + timedelta(hours=6),
        fin=futur + timedelta(hours=7),
        statut=StatutReservation.ANNULEE,
        tarif_final=Decimal("99.00"),
    )
    # Réservation d'une autre salle : ne doit pas apparaître dans les statistiques.
    creer_reservation(
        etudiant,
        autre_salle,
        debut=futur + timedelta(hours=8),
        fin=futur + timedelta(hours=9),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("50.00"),
    )

    client = APIClient()
    client.force_authenticate(gestionnaire)
    reponse = client.get("/api/reservations/tableau-de-bord/")

    assert reponse.status_code == 200
    assert reponse.json() == {
        "total": 4,
        "a_venir": 1,
        "en_cours": 1,
        "terminees": 1,
        "annulees": 1,
        "revenu_total": "47.50",
    }


@pytest.mark.django_db
def test_api_tableau_bord_refuse_admin_et_staff_non_gestionnaire():
    gestionnaire = creer_utilisateur(
        "gest.bord.admin@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.bord.admin@example.com")
    creer_reservation(
        etudiant,
        creer_salle(gestionnaire),
        debut=datetime.now(timezone.utc) + timedelta(days=30),
        fin=datetime.now(timezone.utc) + timedelta(days=30, hours=1),
        tarif_final=Decimal("10.00"),
    )

    admin = creer_utilisateur("admin.bord@example.com", RoleUtilisateur.ADMIN)
    admin.is_staff = True
    admin.is_superuser = True
    admin.save(update_fields=["is_staff", "is_superuser"])

    staff_simple = creer_utilisateur("staff.bord@example.com")
    staff_simple.is_staff = True
    staff_simple.save(update_fields=["is_staff"])

    client = APIClient()
    for compte in (admin, staff_simple):
        client.force_authenticate(compte)
        reponse = client.get("/api/reservations/tableau-de-bord/")
        assert reponse.status_code == 403
        assert (
            reponse.json()["detail"]
            == "Le tableau de bord des réservations est réservé aux gestionnaires."
        )


@pytest.mark.django_db
def test_api_tableau_bord_gestionnaire_sans_reservation_renvoi_compteurs_vides():
    gestionnaire = creer_utilisateur(
        "gest.bord.vide@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    client = APIClient()
    client.force_authenticate(gestionnaire)

    reponse = client.get("/api/reservations/tableau-de-bord/")

    assert reponse.status_code == 200
    assert reponse.json() == {
        "total": 0,
        "a_venir": 0,
        "en_cours": 0,
        "terminees": 0,
        "annulees": 0,
        "revenu_total": "0.00",
    }


@pytest.mark.django_db
def test_api_tableau_bord_synchronise_statuts_et_calcule_revenu():
    gestionnaire = creer_utilisateur(
        "gest.bord.sync@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    autre_gestionnaire = creer_utilisateur(
        "gest.bord.sync.autre@example.com", RoleUtilisateur.GESTIONNAIRE
    )
    etudiant = creer_utilisateur("etu.bord.sync@example.com")
    salle = creer_salle(gestionnaire)
    autre_salle = creer_salle(autre_gestionnaire)
    maintenant = datetime.now(timezone.utc)

    passee_obsolete = creer_reservation(
        etudiant,
        salle,
        debut=maintenant - timedelta(hours=5),
        fin=maintenant - timedelta(hours=4),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("30.00"),
    )
    en_cours_obsolete = creer_reservation(
        etudiant,
        salle,
        debut=maintenant - timedelta(minutes=30),
        fin=maintenant + timedelta(minutes=30),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("20.00"),
    )
    creer_reservation(
        etudiant,
        salle,
        debut=maintenant + timedelta(days=2),
        fin=maintenant + timedelta(days=2, hours=1),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("15.50"),
    )
    creer_reservation(
        etudiant,
        salle,
        debut=maintenant + timedelta(days=3),
        fin=maintenant + timedelta(days=3, hours=1),
        statut=StatutReservation.ANNULEE,
        tarif_final=Decimal("99.00"),
    )
    # Annulée dans le passé : ne doit pas être synchronisée ni comptée en revenu.
    creer_reservation(
        etudiant,
        salle,
        debut=maintenant - timedelta(days=2, hours=3),
        fin=maintenant - timedelta(days=2),
        statut=StatutReservation.ANNULEE,
        tarif_final=Decimal("80.00"),
    )
    # Salle d'un autre gestionnaire : ignorée même si son statut doit être synchronisé.
    creer_reservation(
        etudiant,
        autre_salle,
        debut=maintenant + timedelta(days=4),
        fin=maintenant + timedelta(days=4, hours=1),
        statut=StatutReservation.A_VENIR,
        tarif_final=Decimal("500.00"),
    )

    client = APIClient()
    client.force_authenticate(gestionnaire)
    reponse = client.get("/api/reservations/tableau-de-bord/")

    assert reponse.status_code == 200
    assert reponse.json() == {
        "total": 5,
        "a_venir": 1,
        "en_cours": 1,
        "terminees": 1,
        "annulees": 2,
        "revenu_total": "65.50",
    }

    passee_obsolete.refresh_from_db()
    en_cours_obsolete.refresh_from_db()
    assert passee_obsolete.statut == StatutReservation.TERMINEE
    assert en_cours_obsolete.statut == StatutReservation.EN_COURS


def test_schema_openapi_tableau_bord_expose_un_modele_type():
    schema = SchemaGenerator().get_schema(request=None, public=True)
    operation = schema["paths"]["/api/reservations/tableau-de-bord/"]["get"]
    contenu = operation["responses"]["200"]["content"]["application/json"]["schema"]

    assert "$ref" in contenu
    nom_modele = contenu["$ref"].rsplit("/", 1)[-1]
    modele = schema["components"]["schemas"][nom_modele]

    proprietes = modele["properties"]
    assert set(proprietes) == {
        "total",
        "a_venir",
        "en_cours",
        "terminees",
        "annulees",
        "revenu_total",
    }
    for champ in ("total", "a_venir", "en_cours", "terminees", "annulees"):
        assert proprietes[champ]["type"] == "integer"
        assert proprietes[champ]["minimum"] == 0
    assert "revenu_total" in modele["required"]
