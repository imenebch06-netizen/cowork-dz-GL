"""Tests unitaires de la tarification pure (US-13 / US-14)."""

from datetime import datetime, timezone
from decimal import Decimal

import pytest

from reservations.pricing import calculate_reservation_price


def dt(hour: int, minute: int = 0) -> datetime:
    """Raccourci pour créer un datetime UTC le 2026-04-10."""
    return datetime(2026, 4, 10, hour, minute, tzinfo=timezone.utc)


def test_tarif_normal_sans_reduction():
    """2h en tarif normal (14h-16h), sans email universitaire."""
    result = calculate_reservation_price(
        start=dt(14, 0),
        end=dt(16, 0),
        hourly_rate=Decimal("1000.00"),
    )

    assert result.duration_minutes == 120
    assert result.off_peak_minutes == 0
    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("0.00")
    assert result.total_amount == Decimal("2000.00")
    assert result.discount_applied is False


def test_reduction_heures_creuses_complete():
    """Créneau entièrement en heures creuses (08h-10h) => -30 %."""
    result = calculate_reservation_price(
        start=dt(8, 0),
        end=dt(10, 0),
        hourly_rate=Decimal("1000.00"),
    )

    assert result.off_peak_minutes == 120
    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("600.00")
    assert result.total_amount == Decimal("1400.00")
    assert result.discount_applied is True


def test_reduction_heures_creuses_prorata():
    """Créneau à cheval (10h-12h) : seule la partie 10h-11h est réduite."""
    result = calculate_reservation_price(
        start=dt(10, 0),
        end=dt(12, 0),
        hourly_rate=Decimal("1000.00"),
    )

    # 60 min en heures creuses sur 120 min => remise 30% sur 1h = 300 DZD.
    assert result.off_peak_minutes == 60
    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("300.00")
    assert result.total_amount == Decimal("1700.00")


def test_reduction_email_universitaire():
    """Email universitaire => -30 % sur tout le créneau."""
    result = calculate_reservation_price(
        start=dt(14, 0),
        end=dt(16, 0),
        hourly_rate=Decimal("1000.00"),
        has_university_email=True,
    )

    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("600.00")
    assert result.total_amount == Decimal("1400.00")


def test_pas_de_cumul_reductions():
    """Heures creuses + email universitaire : pas de cumul, max 30 %."""
    result = calculate_reservation_price(
        start=dt(8, 0),
        end=dt(10, 0),
        hourly_rate=Decimal("1000.00"),
        has_university_email=True,
    )

    # Les deux donnent 600 DZD de remise ; le total ne doit pas dépasser 30%.
    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("600.00")
    assert result.total_amount == Decimal("1400.00")


def test_pas_de_cumul_sur_creneau_mixte():
    """Créneau mixte + email universitaire : l'email (30% global) gagne."""
    result = calculate_reservation_price(
        start=dt(10, 0),
        end=dt(12, 0),
        hourly_rate=Decimal("1000.00"),
        has_university_email=True,
    )

    # Off-peak prorata = 300 DZD, email = 600 DZD => on garde 600 DZD.
    assert result.discount_amount == Decimal("600.00")
    assert result.total_amount == Decimal("1400.00")


def test_majoration_weekend_ou_ferie():
    """Week-end/férié applique le multiplicateur configuré."""
    result = calculate_reservation_price(
        start=dt(14, 0),
        end=dt(16, 0),
        hourly_rate=Decimal("1000.00"),
        is_weekend_or_holiday=True,
        weekend_holiday_multiplier=Decimal("1.50"),
    )

    assert result.base_amount == Decimal("3000.00")
    assert result.total_amount == Decimal("3000.00")
    assert result.weekend_or_holiday_applied is True


def test_majoration_weekend_et_reduction_email():
    """Majoration week-end puis réduction email (pas de cumul de réductions)."""
    result = calculate_reservation_price(
        start=dt(14, 0),
        end=dt(16, 0),
        hourly_rate=Decimal("1000.00"),
        has_university_email=True,
        is_weekend_or_holiday=True,
        weekend_holiday_multiplier=Decimal("1.50"),
    )

    # Base majorée = 3000, réduction 30% = 900, total = 2100.
    assert result.base_amount == Decimal("3000.00")
    assert result.discount_amount == Decimal("900.00")
    assert result.total_amount == Decimal("2100.00")


def test_multiplicateur_ignore_hors_week_end():
    """Un multiplicateur fourni sans flag week-end/férié ne doit pas s'appliquer."""
    result = calculate_reservation_price(
        start=dt(14, 0),
        end=dt(16, 0),
        hourly_rate=Decimal("1000.00"),
        is_weekend_or_holiday=False,
        weekend_holiday_multiplier=Decimal("1.50"),
    )

    assert result.base_amount == Decimal("2000.00")
    assert result.discount_amount == Decimal("0.00")
    assert result.total_amount == Decimal("2000.00")
    assert result.weekend_or_holiday_applied is False


def test_arrondi_au_centime():
    """Le total est arrondi au centime (ROUND_HALF_UP)."""
    result = calculate_reservation_price(
        start=dt(9, 0),
        end=dt(10, 0),
        hourly_rate=Decimal("333.33"),
    )

    # 333.33 * 0.70 = 233.331 => 233.33
    assert result.total_amount == Decimal("233.33")
    assert result.discount_amount == Decimal("100.00")


def test_fin_avant_debut_declenche_erreur():
    with pytest.raises(ValueError, match="après le début"):
        calculate_reservation_price(
            start=dt(10, 0),
            end=dt(9, 0),
            hourly_rate=Decimal("1000.00"),
        )


def test_tarif_horaire_negatif_declenche_erreur():
    with pytest.raises(ValueError, match="tarif horaire"):
        calculate_reservation_price(
            start=dt(9, 0),
            end=dt(10, 0),
            hourly_rate=Decimal("-1.00"),
        )


def test_duree_zero_declenche_erreur():
    with pytest.raises(ValueError):
        calculate_reservation_price(
            start=dt(9, 0),
            end=dt(9, 0),
            hourly_rate=Decimal("1000.00"),
        )
