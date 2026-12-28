"""Tests de la recherche de disponibilité par date et plage horaire (US-08 / US-16)."""

import io
from datetime import date, datetime, time, timedelta
from datetime import timezone as dt_timezone
from decimal import Decimal
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from reservations.models import Reservation, StatutReservation

from .disponibilite import ALGIERS_TZ, _plage_horaire, rechercher_salles_disponibles
from .jours_feries import obtenir_jour_ferie
from .models import Equipement, ImageSalle, Salle

User = get_user_model()
DATE_RECHERCHE = timezone.now().astimezone(ALGIERS_TZ).date() + timedelta(days=10)
URL_DISPONIBLES = "/api/salles/disponibles/"


def _datetime(heure, minute=0, jour=DATE_RECHERCHE):
    """Datetime aware en heure d'Alger (ex. 10:00+01:00 = 09:00 UTC)."""
    return datetime.combine(jour, time(heure, minute), tzinfo=ALGIERS_TZ)


def _utc(jour, heure, minute=0):
    """Datetime aware UTC, forme stockée par Django (09:00Z = 10:00 Alger)."""
    return datetime.combine(jour, time(heure, minute), tzinfo=dt_timezone.utc)


class DisponibiliteApiTests(APITestCase):
    """Contrats de `GET /api/salles/disponibles/` en heure d'Alger (UTC+1)."""

    def setUp(self):
        # Aucun appel réseau réel : Nager.Date est systématiquement mocké et le
        # cache est isolé entre les tests (y compris pour assertNumQueries).
        cache.clear()
        patcher = patch(
            "salles.jours_feries.recuperer_jours_feries_api", return_value=[]
        )
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(cache.clear)

        self.gestionnaire = User.objects.create_user(
            email="gest-dispo@example.com",
            password="Password123!",
            nom="Gest",
            prenom="Dispo",
            role="GESTIONNAIRE",
        )
        self.etudiant = User.objects.create_user(
            email="etu-dispo@example.com",
            password="Password123!",
            nom="Etu",
            prenom="Dispo",
            role="ETUDIANT",
        )
        self.equipement = Equipement.objects.create(
            nom="Wi-Fi", categorie="CONNECTIVITE"
        )

        self.salle = self._creer_salle(
            nom="Salle Libre",
            capacite=10,
            ville="Alger",
            wilaya="Alger",
            ouverture=time(8, 0),
            fermeture=time(20, 0),
        )
        self.salle.equipements.add(self.equipement)
        ImageSalle.objects.create(
            salle=self.salle,
            url="https://example.com/libre.jpg",
            est_principale=True,
        )

    def _creer_salle(
        self,
        nom,
        *,
        capacite=8,
        ville="Oran",
        wilaya="Oran",
        ouverture=time(8, 0),
        fermeture=time(20, 0),
        est_active=True,
        fermee_jours_feries=False,
    ):
        return Salle.objects.create(
            proprietaire=self.gestionnaire,
            nom=nom,
            capacite=capacite,
            tarif_horaire=Decimal("1500.00"),
            description="Espace de travail lumineux",
            adresse="1 rue de la Paix",
            ville=ville,
            wilaya=wilaya,
            heure_ouverture=ouverture,
            heure_fermeture=fermeture,
            est_active=est_active,
            fermee_jours_feries=fermee_jours_feries,
        )

    def _reserver(self, salle, debut, fin, statut=StatutReservation.A_VENIR):
        debut_dt = debut if isinstance(debut, datetime) else _datetime(debut)
        fin_dt = fin if isinstance(fin, datetime) else _datetime(fin)
        return Reservation.objects.create(
            etudiant=self.etudiant,
            salle=salle,
            debut=debut_dt,
            fin=fin_dt,
            statut=statut,
        )

    def _rechercher(self, **params):
        query = {
            "date": DATE_RECHERCHE.isoformat(),
            "heure_debut": "10:00",
            "heure_fin": "12:00",
        }
        query.update(params)
        return self.client.get(URL_DISPONIBLES, query)

    def test_plage_horaire_convertit_heure_alger_en_utc(self):
        debut, fin = _plage_horaire(DATE_RECHERCHE, time(10, 0), time(12, 0))

        self.assertEqual(debut.tzinfo, ALGIERS_TZ)
        self.assertEqual(debut.astimezone(dt_timezone.utc), _utc(DATE_RECHERCHE, 9))
        self.assertEqual(fin.astimezone(dt_timezone.utc), _utc(DATE_RECHERCHE, 11))
        self.assertEqual(fin - debut, timedelta(hours=2))

    def test_creneau_libre_retourne_salle_active_avec_relations(self):
        response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        item = response.data[0]
        self.assertEqual(item["nom"], "Salle Libre")
        self.assertEqual(item["equipements"][0]["nom"], "Wi-Fi")
        self.assertEqual(len(item["images"]), 1)

    def test_chevauchement_total_exclut_la_salle(self):
        self._reserver(self.salle, 9, 14)

        response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_chevauchement_partiel_debut_exclut_la_salle(self):
        self._reserver(self.salle, 9, 11)

        self.assertEqual(self._rechercher().data, [])

    def test_chevauchement_partiel_fin_exclut_la_salle(self):
        self._reserver(self.salle, 11, 13)

        self.assertEqual(self._rechercher().data, [])

    def test_reservation_englobante_exclut_la_salle(self):
        self._reserver(self.salle, 8, 18)

        self.assertEqual(self._rechercher().data, [])

    def test_demande_englobant_la_reservation_exclut_la_salle(self):
        self._reserver(self.salle, _datetime(10, 30), _datetime(11, 30))

        self.assertEqual(self._rechercher().data, [])

    def test_creneaux_adjacents_ne_sont_pas_conflictuels(self):
        self._reserver(self.salle, 10, 12)

        apres = self._rechercher(heure_debut="12:00", heure_fin="14:00")
        avant = self._rechercher(heure_debut="08:00", heure_fin="10:00")

        self.assertEqual(apres.status_code, status.HTTP_200_OK)
        self.assertEqual(len(apres.data), 1)
        self.assertEqual(len(avant.data), 1)

    def test_reservation_stockee_en_utc_bloque_le_creneau_alger_equivalent(self):
        # 09:00–11:00 UTC = 10:00–12:00 heure d'Alger (UTC+1).
        self._reserver(self.salle, _utc(DATE_RECHERCHE, 9), _utc(DATE_RECHERCHE, 11))

        self.assertEqual(self._rechercher().data, [])
        self.assertEqual(
            len(self._rechercher(heure_debut="12:00", heure_fin="14:00").data), 1
        )
        self.assertEqual(
            len(self._rechercher(heure_debut="08:00", heure_fin="10:00").data), 1
        )

    def test_changement_de_date_autour_de_minuit_utc_vers_alger(self):
        # 23:30 UTC la veille = 00:30 le jour J à Alger (UTC+1).
        veille = DATE_RECHERCHE - timedelta(days=1)
        salle_nuit = self._creer_salle(
            "Salle Ouverte Tard", ouverture=time(0, 0), fermeture=time(23, 59)
        )
        reservation = self._reserver(
            salle_nuit, _utc(veille, 23, 30), _utc(DATE_RECHERCHE, 1, 0)
        )

        self.assertEqual(reservation.debut, _utc(veille, 23, 30))
        # 00:00–02:00 le jour J à Alger = 23:00Z veille – 01:00Z jour J.
        bloque = self._rechercher(heure_debut="00:00", heure_fin="02:00")
        self.assertEqual(bloque.status_code, status.HTTP_200_OK)
        self.assertEqual(bloque.data, [])
        # 02:00–04:00 à Alger commence exactement à la fin de la réservation.
        libre = self._rechercher(heure_debut="02:00", heure_fin="04:00")
        self.assertEqual([item["nom"] for item in libre.data], ["Salle Ouverte Tard"])

    def test_reservation_annulee_ou_terminee_ne_bloque_pas(self):
        self._reserver(self.salle, 10, 12, statut=StatutReservation.ANNULEE)
        self._reserver(self.salle, 10, 12, statut=StatutReservation.TERMINEE)

        response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_reservation_en_cours_bloque_la_salle(self):
        self._reserver(self.salle, 10, 12, statut=StatutReservation.EN_COURS)

        self.assertEqual(self._rechercher().data, [])

    def test_salle_inactive_exclue(self):
        self._creer_salle("Salle Masquee", est_active=False)

        response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["nom"] for item in response.data], ["Salle Libre"])

    def test_salle_hors_horaires_exclue(self):
        self._creer_salle("Salle Courte", ouverture=time(9, 0), fermeture=time(17, 0))

        avant_ouverture = self._rechercher(heure_debut="08:00", heure_fin="09:00")
        apres_fermeture_courte = self._rechercher(
            heure_debut="18:00", heure_fin="20:00"
        )
        apres_fermeture_toutes = self._rechercher(
            heure_debut="20:00", heure_fin="21:00"
        )
        dans_les_horaires = self._rechercher(heure_debut="09:00", heure_fin="11:00")

        self.assertEqual(
            [item["nom"] for item in avant_ouverture.data], ["Salle Libre"]
        )
        self.assertEqual(
            [item["nom"] for item in apres_fermeture_courte.data], ["Salle Libre"]
        )
        self.assertEqual(apres_fermeture_toutes.data, [])
        self.assertEqual(len(dans_les_horaires.data), 2)

    def test_filtres_optionnels_capacite_recherche_ville_wilaya(self):
        self._creer_salle(
            "Salle Confer", capacite=30, ville="Constantine", wilaya="Constantine"
        )

        capacite = self._rechercher(capacite_min=20)
        texte = self._rechercher(recherche="Confer")
        ville = self._rechercher(ville="Constantine")
        wilaya = self._rechercher(wilaya="Alger")

        self.assertEqual([item["nom"] for item in capacite.data], ["Salle Confer"])
        self.assertEqual([item["nom"] for item in texte.data], ["Salle Confer"])
        self.assertEqual([item["nom"] for item in ville.data], ["Salle Confer"])
        self.assertEqual([item["nom"] for item in wilaya.data], ["Salle Libre"])

    def test_parametres_obligatoires_manquants_renvoient_400(self):
        for manquant in ("date", "heure_debut", "heure_fin"):
            with self.subTest(manquant=manquant):
                params = {
                    "date": DATE_RECHERCHE.isoformat(),
                    "heure_debut": "10:00",
                    "heure_fin": "12:00",
                }
                params.pop(manquant)
                response = self.client.get(URL_DISPONIBLES, params)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(manquant, response.data)

    def test_formats_invalides_renvoient_400(self):
        cas = [
            {"date": "pas-une-date"},
            {"heure_debut": "25:00"},
            {"heure_fin": "midi"},
            {"capacite_min": "abc"},
            {"capacite_min": "0"},
        ]
        for surcharge in cas:
            with self.subTest(surcharge=surcharge):
                response = self._rechercher(**surcharge)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_heure_fin_inferieure_ou_egale_au_debut_renvoie_400(self):
        for debut, fin in (("12:00", "10:00"), ("10:00", "10:00")):
            with self.subTest(debut=debut, fin=fin):
                response = self._rechercher(heure_debut=debut, heure_fin=fin)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("heure_fin", response.data)

    def test_date_passee_renvoie_400(self):
        hier_alger = timezone.now().astimezone(ALGIERS_TZ).date() - timedelta(days=1)
        response = self._rechercher(date=hier_alger.isoformat())

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("date", response.data)

    @patch(
        "salles.serializers.timezone.now",
        return_value=datetime(2026, 12, 25, 23, 30, tzinfo=dt_timezone.utc),
    )
    def test_date_du_jour_calculee_en_heure_d_alger(self, _mock):
        # 23:30 UTC = 00:30 le 26/12 à Alger : le 26 est "aujourd'hui", pas le 25.
        self.assertEqual(
            self._rechercher(date="2026-12-26").status_code, status.HTTP_200_OK
        )
        response = self._rechercher(date="2026-12-25")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("date", response.data)

    @patch(
        "salles.views.rechercher_salles_disponibles", side_effect=RuntimeError("boom")
    )
    def test_erreur_interne_renvoie_500_en_francais_sans_stacktrace(self, _mock):
        response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertEqual(list(response.data.keys()), ["detail"])
        self.assertIn("Impossible de rechercher", response.data["detail"])

    def test_anti_n_plus_un_sur_liste_des_salles_disponibles(self):
        for index in range(3):
            salle = self._creer_salle(f"Salle {index}")
            salle.equipements.add(self.equipement)
            ImageSalle.objects.create(
                salle=salle, url=f"https://example.com/{index}.jpg"
            )

        # 1 requête Salle + 2 requêtes prefetch (equipements, images).
        with self.assertNumQueries(3):
            response = self._rechercher()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 4)


class DisponibiliteJoursFeriesTests(APITestCase):
    """US-16 : blocage des salles `fermee_jours_feries=True` les jours fériés."""

    JOUR_FERIE_FIXE = date(2027, 7, 5)
    JOUR_OUVRE = date(2027, 7, 6)
    FETE_ESTIMEE = date(2027, 3, 10)

    def setUp(self):
        cache.clear()
        patcher = patch(
            "salles.jours_feries.recuperer_jours_feries_api", return_value=[]
        )
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(cache.clear)

        self.gestionnaire = User.objects.create_user(
            email="gest-feries@example.com",
            password="Password123!",
            nom="Gest",
            prenom="Feries",
            role="GESTIONNAIRE",
        )
        self.salle_fermee = self._creer_salle(
            "Salle Fermée les Fériés", fermee_jours_feries=True
        )
        self.salle_ouverte = self._creer_salle(
            "Salle Ouverte les Fériés", fermee_jours_feries=False
        )

    def _creer_salle(self, nom, *, fermee_jours_feries):
        return Salle.objects.create(
            proprietaire=self.gestionnaire,
            nom=nom,
            capacite=8,
            tarif_horaire=Decimal("1500.00"),
            description="Espace de travail lumineux",
            adresse="1 rue de la Paix",
            ville="Alger",
            wilaya="Alger",
            heure_ouverture=time(8, 0),
            heure_fermeture=time(20, 0),
            fermee_jours_feries=fermee_jours_feries,
        )

    def _rechercher(self, jour):
        return self.client.get(
            URL_DISPONIBLES,
            {
                "date": jour.isoformat(),
                "heure_debut": "10:00",
                "heure_fin": "12:00",
            },
        )

    def test_filtre_direct_exclut_uniquement_les_salles_fermees_les_jours_feries(self):
        resultats_ferie = rechercher_salles_disponibles(
            date=self.JOUR_FERIE_FIXE,
            heure_debut=time(10, 0),
            heure_fin=time(12, 0),
        )
        self.assertEqual(
            [salle.nom for salle in resultats_ferie], ["Salle Ouverte les Fériés"]
        )

        resultats_ouvre = rechercher_salles_disponibles(
            date=self.JOUR_OUVRE,
            heure_debut=time(10, 0),
            heure_fin=time(12, 0),
        )
        self.assertEqual(
            {salle.nom for salle in resultats_ouvre},
            {"Salle Fermée les Fériés", "Salle Ouverte les Fériés"},
        )

    def test_http_jour_ferie_fixe_vs_jour_ouvre(self):
        ferie = self._rechercher(self.JOUR_FERIE_FIXE)
        self.assertEqual(ferie.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["nom"] for item in ferie.data], ["Salle Ouverte les Fériés"]
        )
        self.assertFalse(ferie.data[0]["fermee_jours_feries"])

        ouvre = self._rechercher(self.JOUR_OUVRE)
        self.assertEqual(ouvre.status_code, status.HTTP_200_OK)
        self.assertEqual(
            {item["nom"] for item in ouvre.data},
            {"Salle Fermée les Fériés", "Salle Ouverte les Fériés"},
        )

    def test_http_fete_religieuse_est_approximative_bloque_aussi(self):
        self.assertTrue(obtenir_jour_ferie(self.FETE_ESTIMEE)["est_approximatif"])

        response = self._rechercher(self.FETE_ESTIMEE)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["nom"] for item in response.data], ["Salle Ouverte les Fériés"]
        )

    def test_resilience_timeout_et_erreur_http_repli_local_sans_500(self):
        erreurs = [
            URLError("timed out"),
            HTTPError(
                "https://date.nager.at/api/v3/PublicHolidays/2027/DZ",
                503,
                "Service Unavailable",
                {},
                io.BytesIO(b""),
            ),
        ]
        for erreur in erreurs:
            with self.subTest(erreur=type(erreur).__name__):
                cache.clear()
                with patch(
                    "salles.jours_feries.recuperer_jours_feries_api",
                    side_effect=erreur,
                ):
                    response = self._rechercher(self.JOUR_FERIE_FIXE)
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(
                    [item["nom"] for item in response.data],
                    ["Salle Ouverte les Fériés"],
                )

    def test_filtre_jour_ferie_ajoute_zero_requete_sql(self):
        # 1 requête Salle + 2 requêtes prefetch : le calendrier est hors base.
        with self.assertNumQueries(3):
            response = self._rechercher(self.JOUR_FERIE_FIXE)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["nom"] for item in response.data], ["Salle Ouverte les Fériés"]
        )
