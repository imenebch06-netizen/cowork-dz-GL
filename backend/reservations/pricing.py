"""Calcul du tarif d'une réservation (logique pure, sans accès base de données)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, time
from decimal import ROUND_HALF_UP, Decimal

# Fenêtre heures creuses : [08:00, 11:00[ (heure de début incluse, fin exclue).
OFF_PEAK_START = time(8, 0)
OFF_PEAK_END = time(11, 0)

# Réduction de 30 % (heures creuses ou email universitaire).
DISCOUNT_RATE = Decimal("0.30")

# Majoration week-end / jour férié dans la fonction pure : 1.00 par défaut,
# le service appelant choisit le taux métier applicable au créneau.
DEFAULT_WEEKEND_HOLIDAY_MULTIPLIER = Decimal("1.00")

# Taux métier : +20 % le week-end algérien (vendredi-samedi), +30 % un jour férié.
# Un seul taux est appliqué (le férié prime) : jamais de double majoration.
WEEKEND_MULTIPLIER = Decimal("1.20")
HOLIDAY_MULTIPLIER = Decimal("1.30")

MONEY_QUANTUM = Decimal("0.01")
HOUR = Decimal("60")

__all__ = [
    "OFF_PEAK_START",
    "OFF_PEAK_END",
    "DISCOUNT_RATE",
    "DEFAULT_WEEKEND_HOLIDAY_MULTIPLIER",
    "WEEKEND_MULTIPLIER",
    "HOLIDAY_MULTIPLIER",
    "PriceBreakdown",
    "calculate_reservation_price",
]


@dataclass(frozen=True, slots=True)
class PriceBreakdown:
    """Détail d'un calcul de tarif, utile pour l'affichage et les tests."""

    duration_minutes: int
    off_peak_minutes: int
    base_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    discount_applied: bool
    weekend_or_holiday_applied: bool


def _money(value: Decimal) -> Decimal:
    return value.quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)


def _overlap_minutes(
    start: datetime,
    end: datetime,
    window_start: time,
    window_end: time,
) -> int:
    """Minutes du créneau comprises dans une fenêtre horaire quotidienne."""
    if end <= start:
        return 0

    total = 0
    current_day = start.date()
    last_day = end.date()

    while current_day <= last_day:
        window_start_dt = datetime.combine(
            current_day,
            window_start,
            tzinfo=start.tzinfo,
        )
        window_end_dt = datetime.combine(
            current_day,
            window_end,
            tzinfo=start.tzinfo,
        )

        overlap_start = max(start, window_start_dt)
        overlap_end = min(end, window_end_dt)
        if overlap_end > overlap_start:
            total += int((overlap_end - overlap_start).total_seconds() // 60)

        # Passe au jour suivant (les réservations sont normalement intra-journée).
        current_day = current_day.fromordinal(current_day.toordinal() + 1)

    return total


def calculate_reservation_price(
    *,
    start: datetime,
    end: datetime,
    hourly_rate: Decimal,
    has_university_email: bool = False,
    is_weekend_or_holiday: bool = False,
    weekend_holiday_multiplier: Decimal = DEFAULT_WEEKEND_HOLIDAY_MULTIPLIER,
) -> PriceBreakdown:
    """Calcule le tarif d'une réservation.

    Fonction pure : aucun accès base de données, aucun appel réseau, aucun effet
    de bord. Elle ne dépend que de ses paramètres.

    Règles implémentées (Sprint 1 / US-13, US-14) :
    - tarif de base = durée (heures) * tarif horaire ;
    - réduction de 30 % si le créneau est en heures creuses (08h-11h) OU si
      l'utilisateur possède un email universitaire ;
    - les deux réductions ne se cumulent pas (on applique au plus 30 %) ;
    - la réduction "heures creuses" est calculée au prorata des minutes
      effectivement situées dans la fenêtre 08:00-11:00 ;
    - un majorant week-end/jour férié peut être appliqué via
      ``weekend_holiday_multiplier`` (1.00 par défaut) ; ``WEEKEND_MULTIPLIER``
      et ``HOLIDAY_MULTIPLIER`` portent les taux métier (+20 % / +30 %) et
      ``weekend_or_holiday_applied`` signale que le créneau est un week-end
      ou un jour férié, indépendamment de la valeur du multiplicateur.

    Le résultat est arrondi au centime (ROUND_HALF_UP).
    """
    if end <= start:
        raise ValueError("La fin de la réservation doit être après le début.")
    if hourly_rate < 0:
        raise ValueError("Le tarif horaire ne peut pas être négatif.")
    if weekend_holiday_multiplier < 0:
        raise ValueError("Le multiplicateur week-end/férié ne peut pas être négatif.")

    duration_minutes = int((end - start).total_seconds() // 60)
    if duration_minutes <= 0:
        raise ValueError("La durée de la réservation doit être d'au moins une minute.")

    multiplier = Decimal(weekend_holiday_multiplier)
    effective_hourly_rate = _money(Decimal(hourly_rate) * multiplier)
    base_amount = _money((Decimal(duration_minutes) / HOUR) * effective_hourly_rate)

    off_peak_minutes = _overlap_minutes(start, end, OFF_PEAK_START, OFF_PEAK_END)
    off_peak_minutes = min(off_peak_minutes, duration_minutes)

    # Réduction heures creuses : prorata des minutes en fenêtre off-peak.
    off_peak_discount = (
        (Decimal(off_peak_minutes) / HOUR) * effective_hourly_rate * DISCOUNT_RATE
    )

    # Réduction email universitaire : 30 % sur la totalité du créneau.
    university_discount = (
        base_amount * DISCOUNT_RATE if has_university_email else Decimal("0")
    )

    # Pas de cumul : on applique la réduction la plus avantageuse.
    discount_amount = _money(max(off_peak_discount, university_discount))
    discount_amount = min(discount_amount, base_amount)

    total_amount = _money(base_amount - discount_amount)

    return PriceBreakdown(
        duration_minutes=duration_minutes,
        off_peak_minutes=off_peak_minutes,
        base_amount=base_amount,
        discount_amount=discount_amount,
        total_amount=total_amount,
        discount_applied=discount_amount > Decimal("0.00"),
        weekend_or_holiday_applied=is_weekend_or_holiday,
    )
