"""Logique métier de création des réservations (US-14).

Les vues ne contiennent aucune règle métier : elles valident l'entrée via les
serializers, appellent ce service puis traduisent ses exceptions en réponses
HTTP (400 / 409).
"""

from __future__ import annotations

from datetime import datetime, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Count, Sum
from django.utils import timezone

from salles.jours_feries import est_ferie
from salles.models import Salle

from .models import Reservation, StatutReservation
from .pricing import (
    DEFAULT_WEEKEND_HOLIDAY_MULTIPLIER,
    HOLIDAY_MULTIPLIER,
    WEEKEND_MULTIPLIER,
    PriceBreakdown,
    calculate_reservation_price,
)

QUOTA_RESERVATIONS_ACTIVES = 2

# L'Algérie est en UTC+1 toute l'année (plus d'heure d'été depuis 2019).
# Fixed offset évite toute dépendance à la base zoneinfo du système.
ALGERIA_TZ = timezone.get_fixed_timezone(timedelta(hours=1))

MESSAGE_CHEVAUCHEMENT = "Cette salle est déjà réservée sur ce créneau."


class ErreurReservation(Exception):
    """Erreur métier traduite en 400 par la vue."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


class ConflitReservation(ErreurReservation):
    """Créneau déjà occupé : conflit HTTP 409."""

    def __init__(self, message: str = MESSAGE_CHEVAUCHEMENT):
        super().__init__(message, status=409)


def _normaliser_creneau(debut: datetime, fin: datetime) -> tuple[datetime, datetime]:
    """Valide la plage et la ramène à l'heure locale algérienne (UTC+1)."""
    if fin <= debut:
        raise ErreurReservation("La fin doit être postérieure au début.")
    if debut <= timezone.now():
        raise ErreurReservation("La réservation doit commencer dans le futur.")

    debut_local = debut.astimezone(ALGERIA_TZ)
    fin_local = fin.astimezone(ALGERIA_TZ)
    if debut_local.date() != fin_local.date():
        raise ErreurReservation("La réservation doit avoir lieu sur une même journée.")
    return debut_local, fin_local


def _verifier_jour_ferie(salle: Salle, debut: datetime) -> None:
    """Bloque la réservation un jour férié pour les salles fermées ce jour-là."""
    if salle.fermee_jours_feries and est_ferie(debut.date()):
        raise ErreurReservation("Réservation impossible un jour férié.")


def _verifier_horaires(salle: Salle, debut: datetime, fin: datetime) -> None:
    """Vérifie que le créneau respecte les horaires d'ouverture de la salle."""
    if debut.time() < salle.heure_ouverture or fin.time() > salle.heure_fermeture:
        raise ErreurReservation(
            f"Le créneau doit être compris entre {salle.heure_ouverture:%H:%M} "
            f"et {salle.heure_fermeture:%H:%M}."
        )


def determiner_majoration_tarifaire(debut: datetime) -> tuple[bool, Decimal]:
    """Retourne (majoré, multiplicateur) pour un créneau selon le calendrier.

    Règles métier :
    - jour férié algérien (calendrier ``salles``) : +30 % ;
    - week-end algérien (vendredi, samedi) : +20 % ;
    - le jour férié prime sur le week-end, sans cumul des deux taux.
    """
    jour_ferie = est_ferie(debut)
    weekend = debut.weekday() in (4, 5)
    if jour_ferie:
        return True, HOLIDAY_MULTIPLIER
    if weekend:
        return True, WEEKEND_MULTIPLIER
    return False, DEFAULT_WEEKEND_HOLIDAY_MULTIPLIER


def _calculer_tarif(
    utilisateur, salle: Salle, debut: datetime, fin: datetime
) -> PriceBreakdown:
    """Applique la tarification pure aux données de la salle et de l'utilisateur."""
    majore, multiplicateur = determiner_majoration_tarifaire(debut)
    return calculate_reservation_price(
        start=debut,
        end=fin,
        hourly_rate=Decimal(salle.tarif_horaire),
        has_university_email=utilisateur.est_email_universitaire(),
        is_weekend_or_holiday=majore,
        weekend_holiday_multiplier=multiplicateur,
    )


def apercu_tarif(utilisateur, salle: Salle, debut: datetime, fin: datetime) -> dict:
    """Calcule l'aperçu tarifaire affiché dans le formulaire, sans écrire en base."""
    if not salle.est_active:
        raise ErreurReservation("Cette salle n'est pas disponible à la réservation.")

    debut_local, fin_local = _normaliser_creneau(debut, fin)
    _verifier_jour_ferie(salle, debut_local)
    _verifier_horaires(salle, debut_local, fin_local)
    tarif = _calculer_tarif(utilisateur, salle, debut_local, fin_local)

    return {
        "duree_minutes": tarif.duration_minutes,
        "heures_creuses_minutes": tarif.off_peak_minutes,
        "tarif_base": tarif.base_amount,
        "montant_reduction": tarif.discount_amount,
        "tarif_final": tarif.total_amount,
        "reduction_appliquee": tarif.discount_applied,
        "tarif_ferie_applique": tarif.weekend_or_holiday_applied,
    }


def create_reservation(
    utilisateur, *, salle: Salle, debut: datetime, fin: datetime
) -> Reservation:
    """Crée une réservation active en appliquant les règles métier (sequence.md).

    La transaction verrouille la salle et l'utilisateur pour sérialiser les
    demandes concurrentes ; la contrainte d'exclusion PostgreSQL
    (``reservation_no_overlap_active``) reste le dernier rempart atomique.
    """
    synchroniser_statuts_reservations(utilisateur)
    if not salle.est_active:
        raise ErreurReservation("Cette salle n'est pas disponible à la réservation.")

    debut_local, fin_local = _normaliser_creneau(debut, fin)
    _verifier_jour_ferie(salle, debut_local)
    _verifier_horaires(salle, debut_local, fin_local)
    tarif = _calculer_tarif(utilisateur, salle, debut_local, fin_local)

    try:
        with transaction.atomic():
            Salle.objects.select_for_update().get(pk=salle.pk)
            get_user_model().objects.select_for_update().get(pk=utilisateur.pk)

            actives = Reservation.objects.filter(
                etudiant=utilisateur,
                statut__in=Reservation.STATUTS_ACTIFS,
            ).count()
            if actives >= QUOTA_RESERVATIONS_ACTIVES:
                raise ErreurReservation(
                    f"Limite de {QUOTA_RESERVATIONS_ACTIVES} réservations actives "
                    "atteinte."
                )

            chevauche = Reservation.objects.filter(
                salle=salle,
                statut__in=Reservation.STATUTS_ACTIFS,
                debut__lt=fin_local,
                fin__gt=debut_local,
            ).exists()
            if chevauche:
                raise ConflitReservation()

            return Reservation.objects.create(
                etudiant=utilisateur,
                salle=salle,
                debut=debut_local,
                fin=fin_local,
                statut=StatutReservation.A_VENIR,
                tarif_base=tarif.base_amount,
                montant_reduction=tarif.discount_amount,
                tarif_final=tarif.total_amount,
                tarif_ferie_applique=tarif.weekend_or_holiday_applied,
            )
    except IntegrityError as exc:
        message = str(exc)
        if "reservation_no_overlap_active" in message:
            raise ConflitReservation() from exc
        if "reservation_fin_apres_debut" in message:
            raise ErreurReservation("La fin doit être postérieure au début.") from exc
        raise


def synchroniser_statuts_reservations(utilisateur=None) -> None:
    """Met à jour les statuts A_VENIR dont le créneau a débuté ou est terminé.

    Aucun job planifié ne fait évoluer les statuts : on les synchronise à la
    lecture et avant les opérations métier pour qu'une réservation passée ne
    reste pas « à venir » (et ne bloque plus le quota / les créneaux).
    """
    maintenant = timezone.now()
    terminees = Reservation.objects.filter(
        statut=StatutReservation.A_VENIR, fin__lte=maintenant
    )
    en_cours = Reservation.objects.filter(
        statut=StatutReservation.A_VENIR,
        debut__lte=maintenant,
        fin__gt=maintenant,
    )
    if utilisateur is not None:
        terminees = terminees.filter(etudiant=utilisateur)
        en_cours = en_cours.filter(etudiant=utilisateur)

    en_cours.update(statut=StatutReservation.EN_COURS, modifie_le=maintenant)
    terminees.update(statut=StatutReservation.TERMINEE, modifie_le=maintenant)


def annuler_reservation(utilisateur, reservation: Reservation) -> Reservation:
    """Annule une réservation à venir dont l'utilisateur est le réservataire."""
    if reservation.etudiant_id != utilisateur.id:
        raise ErreurReservation(
            "Vous ne pouvez annuler que vos propres réservations.", status=403
        )
    synchroniser_statuts_reservations(utilisateur)
    reservation.refresh_from_db(fields=["statut"])
    if reservation.statut != StatutReservation.A_VENIR:
        raise ErreurReservation("Seule une réservation à venir peut être annulée.")

    reservation.statut = StatutReservation.ANNULEE
    reservation.save(update_fields=["statut", "modifie_le"])
    return reservation


def tableau_de_bord_reservations(utilisateur) -> dict:
    """Agrège les réservations des salles appartenant au gestionnaire connecté."""
    if not utilisateur.est_gestionnaire():
        raise ErreurReservation(
            "Le tableau de bord des réservations est réservé aux gestionnaires.",
            status=403,
        )

    synchroniser_statuts_reservations()
    queryset = Reservation.objects.filter(salle__proprietaire=utilisateur)
    comptes = {
        ligne["statut"]: ligne["total"]
        for ligne in queryset.values("statut").annotate(total=Count("id"))
    }
    revenu = queryset.exclude(statut=StatutReservation.ANNULEE).aggregate(
        total=Sum("tarif_final")
    )["total"] or Decimal("0.00")

    return {
        "total": sum(comptes.values()),
        "a_venir": comptes.get(StatutReservation.A_VENIR, 0),
        "en_cours": comptes.get(StatutReservation.EN_COURS, 0),
        "terminees": comptes.get(StatutReservation.TERMINEE, 0),
        "annulees": comptes.get(StatutReservation.ANNULEE, 0),
        "revenu_total": str(Decimal(revenu).quantize(Decimal("0.01"))),
    }
