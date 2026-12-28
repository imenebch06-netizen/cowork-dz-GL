"""Recherche de salles disponibles sur une plage horaire (US-08).

Tout passe par l'ORM Django : aucune requête SQL brute, aucune dépendance
directe à la base PostgreSQL de production.

Les dates et heures saisies sont interprétées en heure d'Alger
(``Africa/Algiers``, UTC+1 fixe toute l'année) puis converties en aware
datetime pour la comparaison avec ``Reservation.debut`` / ``fin`` (stockés
en UTC par Django avec ``USE_TZ=True``). Ainsi ``10:00`` à Alger correspond
à ``09:00 UTC``.
"""

from datetime import date as date_type
from datetime import datetime, time, timedelta
from datetime import timezone as fixed_timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.db.models import Exists, OuterRef, Q

from reservations.models import Reservation

from .jours_feries import obtenir_jour_ferie
from .models import Salle

try:
    # Fuseau explicite : l'Algérie est en UTC+1 toute l'année, sans DST.
    ALGIERS_TZ = ZoneInfo("Africa/Algiers")
except ZoneInfoNotFoundError:  # pragma: no cover - environnement sans tzdata
    ALGIERS_TZ = fixed_timezone(timedelta(hours=1), name="Africa/Algiers")

# Aligné sur Reservation.STATUTS_ACTIFS : seules ces réservations occupent
# réellement une salle (ANNULEE / TERMINEE ne bloquent pas).
STATUTS_BLOQUANTS = tuple(Reservation.STATUTS_ACTIFS)


def _plage_horaire(date, heure_debut, heure_fin):
    """Construit les bornes aware en heure d'Alger (10:00+01:00 = 09:00Z)."""
    debut = datetime.combine(date, heure_debut, tzinfo=ALGIERS_TZ)
    fin = datetime.combine(date, heure_fin, tzinfo=ALGIERS_TZ)
    return debut, fin


def rechercher_salles_disponibles(
    *,
    date: date_type,
    heure_debut: time,
    heure_fin: time,
    capacite_min: int | None = None,
    recherche: str | None = None,
    ville: str | None = None,
    wilaya: str | None = None,
):
    """Retourne les salles actives, ouvertes et libres sur [début, fin).

    ``date``, ``heure_debut`` et ``heure_fin`` sont exprimés en heure d'Alger
    (``Africa/Algiers``, UTC+1). Les horaires d'ouverture de la salle sont des
    heures locales naïves comparées directement à la plage saisie.

    La requête conserve `select_related` / `prefetch_related` de l'US-07 et
    exclut les salles via un `EXISTS` corrélé (pas de doublon, pas de N+1).
    Les jours fériés algériens (US-16) excluent en plus les salles
    ``fermee_jours_feries=True``, sans requête SQL supplémentaire.
    """
    debut, fin = _plage_horaire(date, heure_debut, heure_fin)

    queryset = (
        Salle.objects.select_related("proprietaire")
        .prefetch_related("equipements", "images")
        .filter(est_active=True)
    )

    # US-16 : un jour férié algérien, seules les salles explicitement ouvertes
    # les jours fériés restent proposées. ``obtenir_jour_ferie`` ne lit pas la
    # base (cache Django 24 h → Nager.Date → repli local) : aucun SQL en plus.
    if obtenir_jour_ferie(date) is not None:
        queryset = queryset.filter(fermee_jours_feries=False)

    queryset = queryset.filter(
        heure_ouverture__lte=heure_debut,
        heure_fermeture__gte=heure_fin,
    )

    if capacite_min is not None:
        queryset = queryset.filter(capacite__gte=capacite_min)
    if recherche:
        queryset = queryset.filter(
            Q(nom__icontains=recherche)
            | Q(description__icontains=recherche)
            | Q(adresse__icontains=recherche)
            | Q(ville__icontains=recherche)
            | Q(wilaya__icontains=recherche)
        )
    if ville:
        queryset = queryset.filter(ville__icontains=ville)
    if wilaya:
        queryset = queryset.filter(wilaya__icontains=wilaya)

    conflits = Reservation.objects.filter(
        salle_id=OuterRef("pk"),
        statut__in=STATUTS_BLOQUANTS,
        debut__lt=fin,
        fin__gt=debut,
    )
    return queryset.filter(~Exists(conflits))
