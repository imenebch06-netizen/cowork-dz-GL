"""Peuple la base avec des comptes, salles et réservations de démonstration.

Commande idempotente : elle peut être relancée sans créer de doublons.
Les dates des réservations sont recalculées par rapport au jour courant pour
que la démonstration reste toujours pertinente.
"""

from __future__ import annotations

import uuid
from datetime import datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import RoleUtilisateur, User
from reservations.models import Reservation, StatutReservation
from reservations.pricing import calculate_reservation_price
from reservations.services import ALGERIA_TZ, determiner_majoration_tarifaire
from salles.management.commands.seed_equipements import EQUIPEMENTS
from salles.models import Equipement, ImageSalle, Salle, TypeSalle

MOT_DE_PASSE_DEMO = "Demo1234!"

COMPTES_DEMO = (
    {
        "email": "admin@dzcowork.dz",
        "nom": "Benali",
        "prenom": "Amina",
        "role": RoleUtilisateur.ADMIN,
        "telephone": "0550000001",
        "adresse": "Béjaïa, Algérie",
        "occupation": "Administratrice de la plateforme",
        "etudes": "Gestion de projet",
        "age": 34,
        "is_staff": True,
        "is_superuser": True,
    },
    {
        "email": "gestionnaire@dzcowork.dz",
        "nom": "Mansouri",
        "prenom": "Karim",
        "role": RoleUtilisateur.GESTIONNAIRE,
        "telephone": "0550000002",
        "adresse": "12 rue des Frères Bouadou, Béjaïa",
        "occupation": "Gestionnaire d'espaces de coworking",
        "etudes": "Commerce et management",
        "age": 29,
        "is_staff": False,
        "is_superuser": False,
    },
    {
        "email": "etudiant@univ-bejaia.dz",
        "nom": "Haddad",
        "prenom": "Lina",
        "role": RoleUtilisateur.ETUDIANT,
        "telephone": "0550000003",
        "adresse": "Cité universitaire, Béjaïa",
        "occupation": "Étudiante en informatique",
        "etudes": "Université de Béjaïa",
        "age": 21,
        "is_staff": False,
        "is_superuser": False,
    },
    {
        "email": "client@example.com",
        "nom": "Bouzid",
        "prenom": "Yacine",
        "role": RoleUtilisateur.ETUDIANT,
        "telephone": "0550000004",
        "adresse": "Alger, Algérie",
        "occupation": "Étudiant en architecture",
        "etudes": "École d'architecture",
        "age": 23,
        "is_staff": False,
        "is_superuser": False,
    },
)

SALLES_DEMO = (
    {
        "nom": "Open Space Lumière",
        "type_salle": TypeSalle.OPEN_SPACE,
        "capacite": 12,
        "tarif_horaire": Decimal("250.00"),
        "description": (
            "Espace lumineux et calme au cœur de Béjaïa, idéal pour réviser "
            "ou travailler en groupe."
        ),
        "surface_m2": 45,
        "etage": "1",
        "adresse": "12 rue des Frères Bouadou",
        "ville": "Béjaïa",
        "wilaya": "Béjaïa",
        "latitude": Decimal("36.751500"),
        "longitude": Decimal("5.056700"),
        "fermee_jours_feries": True,
        "equipements": (
            "Wi-Fi fibre",
            "Prises électriques",
            "Climatisation",
            "Lumière naturelle",
            "Chaises ergonomiques",
            "Café / Thé",
        ),
        "image_url": (
            "https://images.unsplash.com/photo-1497366754035-f200968a6e72"
            "?auto=format&fit=crop&w=1200&q=80"
        ),
    },
    {
        "nom": "Box Révision Zellige",
        "type_salle": TypeSalle.BOX_REVISION,
        "capacite": 2,
        "tarif_horaire": Decimal("120.00"),
        "description": (
            "Box insonorisé pour deux personnes, parfait pour les révisions "
            "intensives ou un appel visio."
        ),
        "surface_m2": 9,
        "etage": "2",
        "adresse": "8 boulevard Krim Belkacem",
        "ville": "Béjaïa",
        "wilaya": "Béjaïa",
        "latitude": Decimal("36.760100"),
        "longitude": Decimal("5.071200"),
        "fermee_jours_feries": True,
        "equipements": (
            "Wi-Fi fibre",
            "Tableau blanc",
            "Isolation phonique",
            "Climatisation",
            "Éclairage studio",
        ),
        "image_url": (
            "https://images.unsplash.com/photo-1497366811353-6870744d04b2"
            "?auto=format&fit=crop&w=1200&q=80"
        ),
    },
    {
        "nom": "Salle de réunion Atlas",
        "type_salle": TypeSalle.SALLE_REUNION,
        "capacite": 10,
        "tarif_horaire": Decimal("450.00"),
        "description": (
            "Salle de réunion équipée pour les projets d'équipe, avec "
            "vidéoprojecteur et visioconférence."
        ),
        "surface_m2": 28,
        "etage": "3",
        "adresse": "24 avenue de l'ALN",
        "ville": "Béjaïa",
        "wilaya": "Béjaïa",
        "latitude": Decimal("36.752900"),
        "longitude": Decimal("5.064300"),
        "fermee_jours_feries": True,
        "equipements": (
            "Wi-Fi fibre",
            "Vidéoprojecteur",
            "Visioconférence",
            "Tableau blanc",
            "Climatisation",
            "Eau fraîche",
        ),
        "image_url": (
            "https://images.unsplash.com/photo-1497366216548-37526070297c"
            "?auto=format&fit=crop&w=1200&q=80"
        ),
    },
    {
        "nom": "Bureau Privé El Kala",
        "type_salle": TypeSalle.BUREAU_PRIVE,
        "capacite": 4,
        "tarif_horaire": Decimal("300.00"),
        "description": (
            "Bureau privé et fonctionnel pour une petite équipe ou des "
            "rendez-vous professionnels."
        ),
        "surface_m2": 18,
        "etage": "4",
        "adresse": "5 place Gueydon",
        "ville": "Béjaïa",
        "wilaya": "Béjaïa",
        "latitude": Decimal("36.754200"),
        "longitude": Decimal("5.061800"),
        "fermee_jours_feries": True,
        "equipements": (
            "Wi-Fi fibre",
            "Imprimante",
            "Casier sécurisé",
            "Climatisation",
            "Chaises ergonomiques",
        ),
        "image_url": (
            "https://images.unsplash.com/photo-1524758631624-e2822e304c36"
            "?auto=format&fit=crop&w=1200&q=80"
        ),
    },
    {
        "nom": "Salle de conférence Sahel",
        "type_salle": TypeSalle.SALLE_CONFERENCE,
        "capacite": 40,
        "tarif_horaire": Decimal("900.00"),
        "description": (
            "Grande salle de conférence pour les événements, ateliers et "
            "présentations de fin de projet."
        ),
        "surface_m2": 90,
        "etage": "RDC",
        "adresse": "1 rue de la Liberté",
        "ville": "Béjaïa",
        "wilaya": "Béjaïa",
        "latitude": Decimal("36.748700"),
        "longitude": Decimal("5.052100"),
        "fermee_jours_feries": True,
        "equipements": (
            "Wi-Fi fibre",
            "Vidéoprojecteur",
            "Micro / Sonorisation",
            "Visioconférence",
            "Accès PMR",
            "Climatisation",
        ),
        "image_url": (
            "https://images.unsplash.com/photo-1505373877841-8d25f7d46678"
            "?auto=format&fit=crop&w=1200&q=80"
        ),
    },
)

RESERVATIONS_DEMO = (
    {
        "cle": "etudiant-open-space-terminee",
        "email": "etudiant@univ-bejaia.dz",
        "salle": "Open Space Lumière",
        "jour_offset": -3,
        "heure_debut": time(9, 0),
        "heure_fin": time(11, 0),
        "statut": StatutReservation.TERMINEE,
    },
    {
        "cle": "client-atlas-terminee",
        "email": "client@example.com",
        "salle": "Salle de réunion Atlas",
        "jour_offset": -5,
        "heure_debut": time(14, 0),
        "heure_fin": time(16, 0),
        "statut": StatutReservation.TERMINEE,
    },
    {
        "cle": "client-box-annulee",
        "email": "client@example.com",
        "salle": "Box Révision Zellige",
        "jour_offset": -2,
        "heure_debut": time(10, 0),
        "heure_fin": time(12, 0),
        "statut": StatutReservation.ANNULEE,
    },
    {
        "cle": "etudiant-open-space-a-venir",
        "email": "etudiant@univ-bejaia.dz",
        "salle": "Open Space Lumière",
        "jour_offset": 2,
        "heure_debut": time(9, 0),
        "heure_fin": time(11, 0),
        "statut": StatutReservation.A_VENIR,
    },
    {
        "cle": "client-atlas-a-venir",
        "email": "client@example.com",
        "salle": "Salle de réunion Atlas",
        "jour_offset": 2,
        "heure_debut": time(14, 0),
        "heure_fin": time(16, 0),
        "statut": StatutReservation.A_VENIR,
    },
)


def _id_reservation_demo(cle: str) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_URL, f"https://dz-cowork.dz/demo/{cle}")


class Command(BaseCommand):
    help = (
        "Crée les comptes, équipements, salles et réservations de démonstration "
        "de façon idempotente."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        equipements = self._seed_equipements()
        comptes = self._seed_comptes()
        salles = self._seed_salles(comptes["gestionnaire@dzcowork.dz"], equipements)
        self._seed_reservations(comptes, salles)

        self.stdout.write(self.style.SUCCESS("Base de démonstration prête."))
        self.stdout.write("")
        self.stdout.write("Comptes de démonstration (mot de passe : Demo1234!) :")
        for compte in COMPTES_DEMO:
            role = RoleUtilisateur(compte["role"]).label
            self.stdout.write(f"  - {compte['email']} ({role})")
        self.stdout.write("")
        self.stdout.write(f"Équipements : {len(equipements)}")
        self.stdout.write(f"Salles : {len(salles)}")
        self.stdout.write(f"Réservations : {len(RESERVATIONS_DEMO)}")

    def _seed_equipements(self):
        equipements = {}
        for categorie, nom in EQUIPEMENTS:
            equipement, _ = Equipement.objects.get_or_create(
                nom=nom,
                defaults={"categorie": categorie},
            )
            equipements[nom] = equipement
        return equipements

    def _seed_comptes(self):
        comptes = {}
        for donnees in COMPTES_DEMO:
            email = donnees["email"]
            defaults = {
                "nom": donnees["nom"],
                "prenom": donnees["prenom"],
                "role": donnees["role"],
                "telephone": donnees["telephone"],
                "adresse": donnees["adresse"],
                "occupation": donnees["occupation"],
                "etudes": donnees["etudes"],
                "age": donnees["age"],
                "is_active": True,
                "is_staff": donnees["is_staff"],
                "is_superuser": donnees["is_superuser"],
            }
            utilisateur, _ = User.objects.update_or_create(
                email=email,
                defaults=defaults,
            )
            if not utilisateur.check_password(MOT_DE_PASSE_DEMO):
                utilisateur.set_password(MOT_DE_PASSE_DEMO)
                utilisateur.save(update_fields=["password"])
            comptes[email] = utilisateur
        return comptes

    def _seed_salles(self, gestionnaire, equipements):
        salles = {}
        for donnees in SALLES_DEMO:
            champs = {
                cle: valeur
                for cle, valeur in donnees.items()
                if cle not in {"nom", "equipements", "image_url"}
            }
            salle, _ = Salle.objects.update_or_create(
                proprietaire=gestionnaire,
                nom=donnees["nom"],
                defaults={"est_active": True, **champs},
            )
            salle.equipements.set([equipements[nom] for nom in donnees["equipements"]])
            ImageSalle.objects.update_or_create(
                salle=salle,
                est_principale=True,
                defaults={
                    "url": donnees["image_url"],
                    "legende": f"Vue principale de {salle.nom}",
                    "ordre": 0,
                },
            )
            salles[salle.nom] = salle
        return salles

    def _seed_reservations(self, comptes, salles):
        aujourd_hui = timezone.localtime(timezone.now(), ALGERIA_TZ).date()
        for donnees in RESERVATIONS_DEMO:
            etudiant = comptes[donnees["email"]]
            salle = salles[donnees["salle"]]
            jour = aujourd_hui + timedelta(days=donnees["jour_offset"])
            debut = datetime.combine(
                jour,
                donnees["heure_debut"],
                tzinfo=ALGERIA_TZ,
            )
            fin = datetime.combine(
                jour,
                donnees["heure_fin"],
                tzinfo=ALGERIA_TZ,
            )
            majore, multiplicateur = determiner_majoration_tarifaire(debut)
            tarif = calculate_reservation_price(
                start=debut,
                end=fin,
                hourly_rate=Decimal(salle.tarif_horaire),
                has_university_email=etudiant.est_email_universitaire(),
                is_weekend_or_holiday=majore,
                weekend_holiday_multiplier=multiplicateur,
            )
            Reservation.objects.update_or_create(
                id=_id_reservation_demo(donnees["cle"]),
                defaults={
                    "etudiant": etudiant,
                    "salle": salle,
                    "debut": debut,
                    "fin": fin,
                    "statut": donnees["statut"],
                    "tarif_base": tarif.base_amount,
                    "montant_reduction": tarif.discount_amount,
                    "tarif_final": tarif.total_amount,
                    "tarif_ferie_applique": tarif.weekend_or_holiday_applied,
                },
            )
