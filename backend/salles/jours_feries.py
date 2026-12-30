"""Import, cache et repli des jours fériés algériens (US-16).

Contrat exposé aux autres modules (Membre B, ``reservations``) ::

    from salles.jours_feries import est_ferie

    if est_ferie(reservation.debut):
        ...

Chaîne de résolution, sans aucune lecture en base de données :
1. cache Django (TTL 24 h, une clé par année) ;
2. API publique Nager.Date
   ``https://date.nager.at/api/v3/PublicHolidays/<annee>/DZ`` avec un timeout
   court (3 s) ; les dates religieuses estimées du fichier local sont
   conservées car Nager.Date ne référence pour l'Algérie que les 5 jours
   fériés fixes ;
3. repli sur ``backend/salles/data/jours_feries_dz.json`` en cas de timeout,
   d'erreur HTTP ou de JSON invalide, avec un ``logger.warning``.

Les ``datetime`` aware sont convertis en heure d'Alger (``Africa/Algiers``,
UTC+1 fixe) avant d'en extraire la date : un créneau à 23:30 UTC le 31
décembre est donc bien un jour férié (1er janvier à Alger). Les ``datetime``
naïfs sont supposés déjà exprimés en heure locale d'Alger.
"""

import json
import logging
import urllib.request
from datetime import date as date_type
from datetime import datetime, timedelta
from datetime import timezone as fixed_timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.core.cache import cache

from .models import SourceJourFerie

logger = logging.getLogger(__name__)

API_URL_MODELE = "https://date.nager.at/api/v3/PublicHolidays/{annee}/DZ"
API_TIMEOUT_SECONDES = 3
CACHE_TTL_SECONDES = 24 * 60 * 60
CACHE_CLE_MODELE = "dz_cowork:jours_feries:{annee}"
FICHIER_REPLI = Path(__file__).resolve().parent / "data" / "jours_feries_dz.json"
ANNEE_MIN = 1900
ANNEE_MAX = 2100

# Fuseau identique à ``salles.disponibilite.ALGIERS_TZ``, défini localement
# pour que ``jours_feries`` ne dépende ni de ``reservations`` ni de la base.
try:
    ALGIERS_TZ = ZoneInfo("Africa/Algiers")
except ZoneInfoNotFoundError:  # pragma: no cover - environnement sans tzdata
    ALGIERS_TZ = fixed_timezone(timedelta(hours=1), name="Africa/Algiers")


def _valider_annee(annee) -> int:
    """Valide une année calendaire avant toute lecture ou requête réseau."""
    if isinstance(annee, bool) or not isinstance(annee, int):
        raise ValueError("L'année doit être un entier.")
    if not ANNEE_MIN <= annee <= ANNEE_MAX:
        raise ValueError(
            f"L'année doit être comprise entre {ANNEE_MIN} et {ANNEE_MAX}."
        )
    return annee


def _normaliser_date(date_cible) -> date_type:
    """Convertit un ``date`` ou ``datetime`` en date calendaire d'Alger."""
    if isinstance(date_cible, datetime):
        if date_cible.tzinfo is not None and date_cible.utcoffset() is not None:
            return date_cible.astimezone(ALGIERS_TZ).date()
        return date_cible.date()
    if isinstance(date_cible, date_type):
        return date_cible
    raise TypeError("date_cible doit être une date ou un datetime.")


def _lire_calendrier_local() -> list[dict]:
    """Lit le fichier JSON de repli et retourne ses entrées normalisées."""
    with FICHIER_REPLI.open("r", encoding="utf-8") as fichier:
        contenu = json.load(fichier)
    entrees = contenu.get("jours_feries")
    if not isinstance(entrees, list):
        raise ValueError("Le calendrier local ne contient pas de liste 'jours_feries'.")

    normalisees = []
    for entree in entrees:
        date_ferie = date_type.fromisoformat(entree["date"]).isoformat()
        normalisees.append(
            {
                "date_ferie": date_ferie,
                "libelle": str(entree["libelle"]),
                "source": SourceJourFerie.FICHIER_LOCAL,
                "est_approximatif": bool(entree.get("est_approximatif", False)),
            }
        )
    return sorted(normalisees, key=lambda item: item["date_ferie"])


def _entrees_locale(annee: int) -> list[dict]:
    """Retourne les jours fériés du fichier local pour une année donnée."""
    prefixe = f"{annee}-"
    return [
        entree
        for entree in _lire_calendrier_local()
        if entree["date_ferie"].startswith(prefixe)
    ]


def recuperer_jours_feries_api(annee: int) -> list[dict]:
    """Interroge Nager.Date pour une année (timeout court, aucune dépendance externe).

    Lève ``OSError`` / ``ValueError`` en cas d'échec afin que l'appelant bascule
    sur le calendrier local.
    """
    _valider_annee(annee)
    url = API_URL_MODELE.format(annee=annee)
    requete = urllib.request.Request(
        url,
        headers={"Accept": "application/json", "User-Agent": "DZ-Cowork/1.0"},
    )
    with urllib.request.urlopen(requete, timeout=API_TIMEOUT_SECONDES) as reponse:
        contenu = reponse.read().decode("utf-8")

    donnees = json.loads(contenu)
    if not isinstance(donnees, list):
        raise ValueError("Réponse JSON inattendue de Nager.Date.")

    entrees = []
    for element in donnees:
        types = element.get("types", ["Public"])
        if "Public" not in types:
            continue
        date_ferie = date_type.fromisoformat(element["date"]).isoformat()
        if not date_ferie.startswith(f"{annee}-"):
            continue
        libelle = element.get("localName") or element.get("name") or "Jour férié"
        entrees.append(
            {
                "date_ferie": date_ferie,
                "libelle": str(libelle),
                "source": SourceJourFerie.NAGER_DATE,
                "est_approximatif": False,
            }
        )
    return sorted(entrees, key=lambda item: item["date_ferie"])


def _fusionner_api_et_local(annee: int, entrees_api: list[dict]) -> list[dict]:
    """Confirme les dates fixes par l'API et conserve les fêtes religieuses locales."""
    par_date = {entree["date_ferie"]: dict(entree) for entree in _entrees_locale(annee)}
    for entree in entrees_api:
        date_ferie = entree["date_ferie"]
        if date_ferie in par_date:
            # Le libellé français du fichier local est conservé.
            par_date[date_ferie]["source"] = SourceJourFerie.NAGER_DATE
            par_date[date_ferie]["est_approximatif"] = False
        else:
            par_date[date_ferie] = dict(entree)
    return [par_date[cle] for cle in sorted(par_date)]


def lister_jours_feries(
    annee: int, *, utiliser_api: bool = True, forcer_rechargement: bool = False
) -> list[dict]:
    """Retourne les jours fériés d'une année (cache 24 h → API → repli local).

    Chaque entrée est un dictionnaire sérialisable JSON avec les clés
    ``date_ferie`` (ISO ``AAAA-MM-JJ``), ``libelle``, ``source`` et
    ``est_approximatif``.
    """
    annee = _valider_annee(annee)
    cle = CACHE_CLE_MODELE.format(annee=annee)
    if not forcer_rechargement:
        en_cache = cache.get(cle)
        if isinstance(en_cache, list):
            return en_cache

    entrees = _entrees_locale(annee)
    if utiliser_api:
        try:
            entrees_api = recuperer_jours_feries_api(annee)
            if entrees_api:
                entrees = _fusionner_api_et_local(annee, entrees_api)
        except (OSError, ValueError, UnicodeError) as exc:
            logger.warning(
                "API Nager.Date indisponible pour l'année %s (%s) ; " "repli sur %s.",
                annee,
                exc,
                FICHIER_REPLI.name,
            )

    cache.set(cle, entrees, CACHE_TTL_SECONDES)
    return entrees


def obtenir_jour_ferie(date_cible) -> dict | None:
    """Retourne l'entrée du jour férié correspondant, ou ``None``."""
    cible = _normaliser_date(date_cible)
    for entree in lister_jours_feries(cible.year):
        if entree["date_ferie"] == cible.isoformat():
            return entree
    return None


def est_ferie(date_cible) -> bool:
    """Indique si ``date_cible`` est un jour férié algérien.

    ``date_cible`` peut être un ``datetime.date`` ou un ``datetime`` (aware
    converti en heure d'Alger, naif supposé en heure d'Alger). Ne lève jamais
    d'exception réseau : l'API est interrogée avec un timeout de 3 s et le
    calendrier local prend le relais en cas d'indisponibilité.
    """
    return obtenir_jour_ferie(date_cible) is not None
