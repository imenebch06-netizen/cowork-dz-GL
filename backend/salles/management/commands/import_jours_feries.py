"""Importe les jours fériés algériens en base de façon idempotente (US-16)."""

from datetime import date as date_type

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from salles.jours_feries import (
    ALGIERS_TZ,
    _valider_annee,
    lister_jours_feries,
)
from salles.models import JourFerie


class Command(BaseCommand):
    help = (
        "Peuple la table JourFerie pour une année depuis Nager.Date ou le "
        "calendrier local de repli, sans créer de doublons."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--annee",
            type=int,
            default=None,
            help="Année à importer (défaut : année courante en heure d'Alger).",
        )
        parser.add_argument(
            "--offline",
            action="store_true",
            help=(
                "N'appelle pas l'API Nager.Date : utilise uniquement le fichier local."
            ),
        )
        parser.add_argument(
            "--forcer",
            action="store_true",
            help="Ignore le cache Django de 24 h avant l'import.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        annee = options["annee"] or timezone.now().astimezone(ALGIERS_TZ).year
        try:
            _valider_annee(annee)
        except ValueError as exc:
            raise CommandError(str(exc)) from exc

        entrees = lister_jours_feries(
            annee,
            utiliser_api=not options["offline"],
            forcer_rechargement=options["forcer"],
        )

        ajoutes = 0
        mis_a_jour = 0
        for entree in entrees:
            _, created = JourFerie.objects.update_or_create(
                date_ferie=date_type.fromisoformat(entree["date_ferie"]),
                defaults={
                    "libelle": entree["libelle"],
                    "source": entree["source"],
                    "est_approximatif": entree["est_approximatif"],
                },
            )
            if created:
                ajoutes += 1
            else:
                mis_a_jour += 1

        total = JourFerie.objects.filter(date_ferie__year=annee).count()
        self.stdout.write(
            self.style.SUCCESS(
                f"Année {annee} : {ajoutes} jour(s) férié(s) ajouté(s), "
                f"{mis_a_jour} mis à jour ; total en base pour {annee} : {total}."
            )
        )
