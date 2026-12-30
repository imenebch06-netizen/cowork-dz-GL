"""Tests des jours fériés algériens : contrat, cache, repli, API et import (US-16).

Aucun test ne doit effectuer d'appel réseau réel : la fixture autouse
``_pas_de_reseau`` remplace l'appel à Nager.Date et vide le cache Django
avant chaque test.
"""

import io
import json
import logging
from datetime import date, datetime
from datetime import timezone as dt_timezone
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError, URLError

import pytest
from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from rest_framework import status
from rest_framework.test import APIClient

from . import jours_feries
from .jours_feries import (
    API_TIMEOUT_SECONDES,
    CACHE_CLE_MODELE,
    CACHE_TTL_SECONDES,
    est_ferie,
    lister_jours_feries,
    obtenir_jour_ferie,
    recuperer_jours_feries_api,
)
from .models import JourFerie

URL_JOURS_FERIES = "/api/salles/jours-feries/"
API_REELLE = recuperer_jours_feries_api
TOTAL_JOURS_PAR_AN = 14


@pytest.fixture(autouse=True)
def _pas_de_reseau(monkeypatch):
    """Remplace Nager.Date par un mock et isole le cache entre les tests."""

    def _api_mockee(annee):
        return _entrees_api_fixes(annee)

    monkeypatch.setattr(jours_feries, "recuperer_jours_feries_api", _api_mockee)
    cache.clear()
    yield
    cache.clear()


def _payload_nager_date(annee):
    """Réponse JSON brute typique de Nager.Date pour l'Algérie (5 jours fixes)."""
    noms = (
        ("01-01", "New Year's Day"),
        ("01-12", "Amazigh New Year"),
        ("05-01", "Labour Day"),
        ("07-05", "Independence Day"),
        ("11-01", "Revolution Day"),
    )
    return [
        {
            "date": f"{annee}-{mois_jour}",
            "localName": libelle,
            "name": libelle,
            "countryCode": "DZ",
            "fixed": False,
            "global": True,
            "types": ["Public"],
        }
        for mois_jour, libelle in noms
    ]


def _entrees_api_fixes(annee):
    """Entrées normalisées renvoyées par ``recuperer_jours_feries_api`` (mock)."""
    return [
        {
            "date_ferie": element["date"],
            "libelle": element["localName"],
            "source": "NAGER_DATE",
            "est_approximatif": False,
        }
        for element in _payload_nager_date(annee)
    ]


class TestContratEstFerie:
    """Contrat ``est_ferie(date)`` exposé à Membre B."""

    @pytest.mark.parametrize(
        "jour",
        [
            date(2026, 1, 1),  # Nouvel An
            date(2026, 1, 12),  # Yennayer
            date(2026, 3, 20),  # Aïd el-Fitr (estimé)
            date(2026, 3, 21),  # Aïd el-Fitr, 2e jour (estimé)
            date(2026, 3, 22),  # Aïd el-Fitr, 3e jour (estimé)
            date(2026, 5, 1),  # Fête du Travail
            date(2026, 5, 27),  # Aïd el-Adha (estimé)
            date(2026, 5, 28),  # Aïd el-Adha, 2e jour (estimé)
            date(2026, 5, 29),  # Aïd el-Adha, 3e jour (estimé)
            date(2026, 6, 16),  # 1er Muharram (estimé)
            date(2026, 6, 25),  # Achoura (estimé)
            date(2026, 7, 5),  # Indépendance
            date(2026, 8, 25),  # Mawlid (estimé)
            date(2026, 11, 1),  # Révolution
            date(2027, 3, 10),  # Aïd el-Fitr 2027 (estimé)
            date(2027, 3, 11),  # Aïd el-Fitr 2027, 2e jour (estimé)
            date(2027, 3, 12),  # Aïd el-Fitr 2027, 3e jour (estimé)
            date(2027, 5, 17),  # Aïd el-Adha 2027 (estimé)
            date(2027, 5, 18),  # Aïd el-Adha 2027, 2e jour (estimé)
            date(2027, 5, 19),  # Aïd el-Adha 2027, 3e jour (estimé)
            date(2027, 11, 1),  # Révolution 2027
        ],
    )
    def test_dates_feriees(self, jour):
        assert est_ferie(jour) is True
        assert JourFerie.est_ferie(jour) is True

    @pytest.mark.parametrize(
        "jour",
        [date(2025, 12, 31), date(2026, 1, 2), date(2026, 12, 28), date(2027, 2, 14)],
    )
    def test_dates_non_feriees(self, jour):
        assert est_ferie(jour) is False
        assert JourFerie.est_ferie(jour) is False

    def test_datetime_aware_converti_en_heure_d_alger(self):
        # 00:30 UTC le 1er janvier = 01:30 à Alger -> férié.
        assert est_ferie(datetime(2026, 1, 1, 0, 30, tzinfo=dt_timezone.utc)) is True
        # 23:30 UTC le 31 décembre = 00:30 à Alger le 1er janvier -> férié.
        assert est_ferie(datetime(2025, 12, 31, 23, 30, tzinfo=dt_timezone.utc)) is True
        # 23:30 UTC le 1er janvier = 00:30 à Alger le 2 janvier -> non férié.
        assert est_ferie(datetime(2026, 1, 1, 23, 30, tzinfo=dt_timezone.utc)) is False

    def test_datetime_naif_suppose_en_heure_d_alger(self):
        assert est_ferie(datetime(2026, 1, 1, 10, 0)) is True
        assert est_ferie(datetime(2026, 1, 2, 10, 0)) is False

    def test_type_invalide_leve_une_erreur_controlee(self):
        with pytest.raises(TypeError, match="date ou un datetime"):
            est_ferie("2026-01-01")

    def test_obtenir_jour_ferie_retourne_le_libelle_et_la_source(self):
        jour = obtenir_jour_ferie(date(2026, 1, 1))
        assert jour == {
            "date_ferie": "2026-01-01",
            "libelle": "Nouvel An",
            "source": "NAGER_DATE",
            "est_approximatif": False,
        }
        fete_religieuse = obtenir_jour_ferie(date(2026, 3, 20))
        assert fete_religieuse["est_approximatif"] is True
        assert "Aïd el-Fitr" in fete_religieuse["libelle"]
        assert obtenir_jour_ferie(date(2026, 12, 28)) is None


class TestCacheEtRepli:
    """Cache Django 24 h, fusion API + dates religieuses et repli local."""

    def test_cache_evite_un_second_appel_api(self):
        with (
            patch(
                "salles.jours_feries.recuperer_jours_feries_api",
                return_value=_entrees_api_fixes(2026),
            ) as mock_api,
            patch("salles.jours_feries.cache.set", wraps=cache.set) as mock_set,
        ):
            premier = lister_jours_feries(2026)
            second = lister_jours_feries(2026)
            assert mock_api.call_count == 1
            assert second == premier
            assert mock_set.call_args.args[2] == CACHE_TTL_SECONDES
        assert cache.get(CACHE_CLE_MODELE.format(annee=2026)) == premier

    def test_api_confirme_les_dates_fixes_et_conserve_les_fetes_religieuses(self):
        with patch(
            "salles.jours_feries.recuperer_jours_feries_api",
            return_value=_entrees_api_fixes(2026),
        ):
            entrees = lister_jours_feries(2026)
        par_date = {entree["date_ferie"]: entree for entree in entrees}
        assert len(entrees) == TOTAL_JOURS_PAR_AN
        assert par_date["2026-01-01"]["source"] == "NAGER_DATE"
        assert par_date["2026-01-01"]["libelle"] == "Nouvel An"
        assert par_date["2026-01-01"]["est_approximatif"] is False
        assert par_date["2026-03-20"]["source"] == "FICHIER_LOCAL"
        assert par_date["2026-03-20"]["est_approximatif"] is True

    @pytest.mark.parametrize(
        "erreur",
        [
            URLError("timed out"),
            HTTPError(
                "https://date.nager.at/api/v3/PublicHolidays/2026/DZ",
                503,
                "Service Unavailable",
                {},
                io.BytesIO(b""),
            ),
            json.JSONDecodeError("Invalid JSON", "<body>", 0),
            ValueError("Réponse JSON inattendue de Nager.Date."),
        ],
    )
    def test_repli_local_avec_warning_si_api_indisponible(self, erreur, caplog):
        with (
            patch("salles.jours_feries.recuperer_jours_feries_api", side_effect=erreur),
            caplog.at_level(logging.WARNING, logger="salles.jours_feries"),
        ):
            entrees = lister_jours_feries(2026)
        assert len(entrees) == TOTAL_JOURS_PAR_AN
        assert all(e["source"] == "FICHIER_LOCAL" for e in entrees)
        assert est_ferie(date(2026, 1, 1)) is True
        assert any("Nager.Date indisponible" in msg for msg in caplog.messages)

    def test_lecture_de_l_api_avec_urlopen_mocke(self):
        payload = json.dumps(_payload_nager_date(2026)).encode("utf-8")
        reponse = MagicMock()
        reponse.__enter__.return_value.read.return_value = payload
        with patch(
            "salles.jours_feries.urllib.request.urlopen", return_value=reponse
        ) as mock_urlopen:
            entrees = API_REELLE(2026)
        assert len(entrees) == 5
        requete = mock_urlopen.call_args.args[0]
        assert requete.full_url == (
            "https://date.nager.at/api/v3/PublicHolidays/2026/DZ"
        )
        assert mock_urlopen.call_args.kwargs["timeout"] == API_TIMEOUT_SECONDES
        assert entrees[0]["libelle"] == "New Year's Day"
        assert entrees[0]["source"] == "NAGER_DATE"

    def test_api_filtre_les_entrees_non_publiques(self):
        payload = json.dumps(
            [{"date": "2026-02-22", "name": "Fraternité", "types": []}]
        ).encode("utf-8")
        reponse = MagicMock()
        reponse.__enter__.return_value.read.return_value = payload
        with patch("salles.jours_feries.urllib.request.urlopen", return_value=reponse):
            assert API_REELLE(2026) == []

    @pytest.mark.parametrize("annee", [1899, 2101])
    def test_annee_hors_borne_leve_une_erreur(self, annee):
        with pytest.raises(ValueError, match="entre 1900 et 2100"):
            lister_jours_feries(annee)


@pytest.mark.django_db
class TestEndpointEtCommande:
    """Endpoint lecture seule et commande d'import idempotente."""

    @pytest.fixture(autouse=True)
    def _client_et_api(self, monkeypatch):
        self.client = APIClient()
        monkeypatch.setattr(
            jours_feries,
            "recuperer_jours_feries_api",
            lambda annee: _entrees_api_fixes(annee),
        )

    def test_endpoint_public_retourne_les_jours_feries_de_l_annee(self):
        reponse = self.client.get(f"{URL_JOURS_FERIES}?annee=2026")
        assert reponse.status_code == status.HTTP_200_OK
        donnees = reponse.json()
        assert len(donnees) == TOTAL_JOURS_PAR_AN
        assert [item["date_ferie"] for item in donnees] == sorted(
            item["date_ferie"] for item in donnees
        )
        assert set(donnees[0]) == {
            "date_ferie",
            "libelle",
            "source",
            "est_approximatif",
        }
        assert donnees[0]["date_ferie"] == "2026-01-01"
        assert donnees[0]["source"] == "NAGER_DATE"

    def test_endpoint_sans_annee_utilise_l_annee_courante_a_alger(self):
        from django.utils import timezone

        from .jours_feries import ALGIERS_TZ

        annee = timezone.now().astimezone(ALGIERS_TZ).year
        reponse = self.client.get(URL_JOURS_FERIES)
        assert reponse.status_code == status.HTTP_200_OK
        assert all(
            item["date_ferie"].startswith(f"{annee}-") for item in reponse.json()
        )

    @pytest.mark.parametrize("annee", ["abc", "1899", "2101"])
    def test_endpoint_annee_invalide_renvoie_400_en_francais(self, annee):
        reponse = self.client.get(f"{URL_JOURS_FERIES}?annee={annee}")
        assert reponse.status_code == status.HTTP_400_BAD_REQUEST
        assert "année" in str(reponse.json()).lower()

    def test_commande_import_idempotente(self):
        sortie = io.StringIO()
        call_command(
            "import_jours_feries", "--annee", "2026", "--offline", stdout=sortie
        )
        assert (
            JourFerie.objects.filter(date_ferie__year=2026).count()
            == TOTAL_JOURS_PAR_AN
        )
        assert f"{TOTAL_JOURS_PAR_AN} jour(s) férié(s) ajouté(s)" in sortie.getvalue()

        sortie = io.StringIO()
        call_command(
            "import_jours_feries", "--annee", "2026", "--offline", stdout=sortie
        )
        assert (
            JourFerie.objects.filter(date_ferie__year=2026).count()
            == TOTAL_JOURS_PAR_AN
        )
        assert f"{TOTAL_JOURS_PAR_AN} mis à jour" in sortie.getvalue()
        jour_fixe = JourFerie.objects.get(date_ferie=date(2026, 1, 1))
        assert jour_fixe.libelle == "Nouvel An"
        fete_religieuse = JourFerie.objects.get(date_ferie=date(2026, 3, 20))
        assert fete_religieuse.est_approximatif is True

    def test_commande_annee_invalide_leve_command_error(self):
        with pytest.raises(CommandError, match="entre 1900 et 2100"):
            call_command("import_jours_feries", "--annee", "1800", "--offline")
