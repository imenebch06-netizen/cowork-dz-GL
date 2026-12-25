"""Peuple le catalogue d'équipements de façon idempotente."""

from django.core.management.base import BaseCommand
from django.db import transaction

from salles.models import CategorieEquipement, Equipement

EQUIPEMENTS = (
    (CategorieEquipement.CONNECTIVITE, "Wi-Fi fibre"),
    (CategorieEquipement.CONNECTIVITE, "Ethernet / RJ45"),
    (CategorieEquipement.CONNECTIVITE, "Prises électriques"),
    (CategorieEquipement.CONNECTIVITE, "Multiprises USB"),
    (CategorieEquipement.AUDIOVISUEL, "Vidéoprojecteur"),
    (CategorieEquipement.AUDIOVISUEL, "Écran TV / Moniteur"),
    (CategorieEquipement.AUDIOVISUEL, "Tableau blanc"),
    (CategorieEquipement.AUDIOVISUEL, "Visioconférence"),
    (CategorieEquipement.AUDIOVISUEL, "Micro / Sonorisation"),
    (CategorieEquipement.AUDIOVISUEL, "Éclairage studio"),
    (CategorieEquipement.CONFORT, "Climatisation"),
    (CategorieEquipement.CONFORT, "Chauffage"),
    (CategorieEquipement.CONFORT, "Lumière naturelle"),
    (CategorieEquipement.CONFORT, "Isolation phonique"),
    (CategorieEquipement.CONFORT, "Chaises ergonomiques"),
    (CategorieEquipement.CONFORT, "Accès PMR"),
    (CategorieEquipement.SERVICES, "Café / Thé"),
    (CategorieEquipement.SERVICES, "Eau fraîche"),
    (CategorieEquipement.SERVICES, "Imprimante"),
    (CategorieEquipement.SERVICES, "Scanner"),
    (CategorieEquipement.SERVICES, "Casier sécurisé"),
)


class Command(BaseCommand):
    help = "Peuple le catalogue d'équipements sans créer de doublons."

    @transaction.atomic
    def handle(self, *args, **options):
        ajoutes = 0
        for categorie, nom in EQUIPEMENTS:
            _, created = Equipement.objects.get_or_create(
                nom=nom,
                defaults={"categorie": categorie},
            )
            if created:
                ajoutes += 1

        total = Equipement.objects.count()
        self.stdout.write(
            self.style.SUCCESS(
                f"{ajoutes} équipement(s) ajouté(s) ; total en base : {total}."
            )
        )
