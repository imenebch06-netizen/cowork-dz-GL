"""Logique métier d'authentification et de gestion des comptes."""

from pathlib import Path

import cloudinary
import cloudinary.uploader
from django.conf import settings
from django.contrib.auth import authenticate
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from reservations.models import Reservation, StatutReservation
from salles.models import Salle

from .models import (
    DemandeGestionnaire,
    Experience,
    RoleUtilisateur,
    StatutDemande,
    User,
)


class InvalidCredentialsError(Exception):
    """Les identifiants fournis ne correspondent à aucun compte actif."""


class UserManagementError(Exception):
    """Base des erreurs métier de gestion des comptes."""


class CannotManageSuperuserError(UserManagementError):
    """Un superutilisateur ne peut être géré que par un superutilisateur."""


class SelfAccountActionError(UserManagementError):
    """Action interdite sur son propre compte."""


class LastSuperuserError(UserManagementError):
    """Action interdite : elle laisserait l'application sans superutilisateur."""


class RelatedDataError(UserManagementError):
    """Suppression refusée : le compte possède encore des données liées."""


class AdminRoleError(UserManagementError):
    """Seul un superutilisateur peut attribuer le rôle administrateur."""


class DemandeGestionnaireError(Exception):
    """Base des erreurs métier sur les demandes de gestionnaire."""


class RegistreUploadError(Exception):
    """Erreur contrôlée lors de l'envoi du registre vers un stockage externe."""

    def __init__(self, code_http, detail=None, erreurs_champs=None):
        super().__init__(detail or "Erreur lors de l'envoi du registre de commerce.")
        self.code_http = code_http
        self.detail = detail
        self.erreurs_champs = erreurs_champs or {}


class RoleIncompatibleError(DemandeGestionnaireError):
    """Le rôle actuel de l'utilisateur ne permet pas la demande."""


class DemandeDejaEnAttenteError(DemandeGestionnaireError):
    """Une demande en attente existe déjà pour cet utilisateur."""


class DemandeDejaTraiteeError(DemandeGestionnaireError):
    """La demande a déjà été approuvée ou refusée."""


def register_user(*, email, password, nom, prenom):
    """Crée un compte étudiant avec un mot de passe haché en Argon2."""
    return User.objects.create_user(
        email=email,
        password=password,
        nom=nom,
        prenom=prenom,
    )


def authenticate_user(*, email, password):
    """Vérifie les identifiants et retourne l'utilisateur actif correspondant."""
    user = authenticate(request=None, username=email, password=password)
    if user is None:
        raise InvalidCredentialsError("Adresse e-mail ou mot de passe incorrect.")
    return user


def issue_tokens_for_user(user):
    """Émet une paire de jetons JWT (access + refresh) pour un utilisateur."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


def create_user_account(
    *,
    email,
    password,
    nom,
    prenom,
    role=None,
    is_active=True,
    acteur=None,
    occupation="",
    adresse="",
    telephone="",
    age=None,
    etudes="",
):
    """Crée un compte depuis l'administration (mot de passe haché en Argon2)."""
    role = role or RoleUtilisateur.ETUDIANT
    if role == RoleUtilisateur.ADMIN and (acteur is None or not acteur.is_superuser):
        raise AdminRoleError(
            "Seul un superutilisateur peut attribuer le rôle administrateur."
        )
    return User.objects.create_user(
        email=email,
        password=password,
        nom=nom,
        prenom=prenom,
        role=role,
        is_active=is_active,
        occupation=occupation,
        adresse=adresse,
        telephone=telephone,
        age=age,
        etudes=etudes,
    )


def update_user_account(utilisateur, *, acteur, donnees):
    """Met à jour un compte en appliquant les règles de sécurité."""
    donnees = dict(donnees)

    if utilisateur.is_superuser and not acteur.is_superuser:
        raise CannotManageSuperuserError(
            "Seul un superutilisateur peut modifier un superutilisateur."
        )

    if donnees.get("role") == RoleUtilisateur.ADMIN and not acteur.is_superuser:
        raise AdminRoleError(
            "Seul un superutilisateur peut attribuer le rôle administrateur."
        )

    if utilisateur.pk == acteur.pk and donnees.get("is_active") is False:
        raise SelfAccountActionError(
            "Vous ne pouvez pas désactiver votre propre compte."
        )

    if utilisateur.is_superuser and donnees.get("is_active") is False:
        autres_superusers = User.objects.filter(
            is_superuser=True, is_active=True
        ).exclude(pk=utilisateur.pk)
        if not autres_superusers.exists():
            raise LastSuperuserError(
                "Le dernier superutilisateur actif ne peut pas être désactivé."
            )

    password = donnees.pop("password", None)
    for champ, valeur in donnees.items():
        setattr(utilisateur, champ, valeur)
    if password:
        utilisateur.set_password(password)
    utilisateur.save()
    return utilisateur


def update_user_profile(utilisateur, *, donnees):
    """Met à jour les champs de profil de l'utilisateur connecté."""
    champs_autorises = {
        "email",
        "nom",
        "prenom",
        "occupation",
        "adresse",
        "telephone",
        "age",
        "etudes",
    }
    for champ, valeur in donnees.items():
        if champ not in champs_autorises:
            continue
        if isinstance(valeur, str):
            valeur = valeur.strip()
        setattr(utilisateur, champ, valeur)
    if utilisateur.email:
        utilisateur.email = utilisateur.email.strip().lower()
    utilisateur.save()
    return utilisateur


def lister_experiences(utilisateur):
    """Retourne les expériences d'un utilisateur, les plus récentes d'abord."""
    return Experience.objects.filter(utilisateur=utilisateur)


def creer_experience(*, utilisateur, donnees):
    """Ajoute une expérience structurée au profil d'un utilisateur."""
    return Experience.objects.create(utilisateur=utilisateur, **donnees)


def modifier_experience(experience, *, donnees):
    """Met à jour une expérience existante."""
    for champ, valeur in donnees.items():
        setattr(experience, champ, valeur)
    experience.save()
    return experience


def supprimer_experience(experience):
    """Supprime définitivement une expérience."""
    experience.delete()


def delete_user_account(utilisateur, *, acteur):
    """Supprime un compte après vérification des protections métier."""
    if utilisateur.pk == acteur.pk:
        raise SelfAccountActionError(
            "Vous ne pouvez pas supprimer votre propre compte."
        )

    if utilisateur.is_superuser:
        if not acteur.is_superuser:
            raise CannotManageSuperuserError(
                "Seul un superutilisateur peut supprimer un superutilisateur."
            )
        autres_superusers = User.objects.filter(
            is_superuser=True, is_active=True
        ).exclude(pk=utilisateur.pk)
        if not autres_superusers.exists():
            raise LastSuperuserError(
                "Le dernier superutilisateur ne peut pas être supprimé."
            )

    if utilisateur.salles.exists():
        raise RelatedDataError(
            "Ce compte possède des salles : désactivez-le au lieu de le supprimer."
        )

    utilisateur.delete()


DOSSIER_CLOUDINARY_REGISTRES = "dz-cowork/registres-commerce"


def _configurer_cloudinary():
    cloud_name = getattr(settings, "CLOUDINARY_CLOUD_NAME", "")
    api_key = getattr(settings, "CLOUDINARY_API_KEY", "")
    api_secret = getattr(settings, "CLOUDINARY_API_SECRET", "")
    if not (cloud_name and api_key and api_secret):
        raise RegistreUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "L'hébergement des documents (Cloudinary) n'est pas configuré. "
                "Veuillez contacter l'administrateur."
            ),
        )

    cloudinary.config(
        cloud_name=cloud_name,
        api_key=api_key,
        api_secret=api_secret,
        secure=True,
    )


def envoyer_registre_vers_cloudinary(fichier):
    """Envoie le registre validé vers Cloudinary et retourne son URL HTTPS."""
    _configurer_cloudinary()
    extension = Path(getattr(fichier, "name", "") or "").suffix.lower()
    resource_type = "raw" if extension == ".pdf" else "image"
    try:
        resultat = cloudinary.uploader.upload(
            fichier,
            folder=DOSSIER_CLOUDINARY_REGISTRES,
            resource_type=resource_type,
        )
    except Exception as exc:
        raise RegistreUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "L'envoi du registre de commerce vers Cloudinary a échoué. "
                "Veuillez réessayer."
            ),
        ) from exc

    url = resultat.get("secure_url") if isinstance(resultat, dict) else None
    if not isinstance(url, str) or not url.startswith("https://") or len(url) > 500:
        raise RegistreUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Cloudinary n'a pas renvoyé d'URL de document exploitable. "
                "Veuillez réessayer."
            ),
        )
    return url


def soumettre_demande_gestionnaire(*, utilisateur, registre_commerce):
    """Crée une demande de rôle gestionnaire en attente d'approbation.

    Le registre est envoyé vers un stockage externe (Cloudinary) : le disque
    de Render en offre gratuite est éphémère et ne doit pas contenir les
    fichiers uploadés.
    """
    if utilisateur.est_gestionnaire():
        raise RoleIncompatibleError("Vous êtes déjà gestionnaire.")
    if utilisateur.est_admin():
        raise RoleIncompatibleError(
            "Un administrateur ne peut pas demander le rôle gestionnaire."
        )
    if DemandeGestionnaire.objects.filter(
        utilisateur=utilisateur, statut=StatutDemande.EN_ATTENTE
    ).exists():
        raise DemandeDejaEnAttenteError(
            "Une demande est déjà en attente de traitement."
        )
    url_registre = envoyer_registre_vers_cloudinary(registre_commerce)
    return DemandeGestionnaire.objects.create(
        utilisateur=utilisateur,
        registre_commerce=url_registre,
    )


def _verifier_demande_en_attente(demande):
    if demande.statut != StatutDemande.EN_ATTENTE:
        raise DemandeDejaTraiteeError("Cette demande a déjà été traitée.")


@transaction.atomic
def approuver_demande_gestionnaire(demande, *, acteur):
    """Approuve la demande et promeut l'utilisateur au rôle gestionnaire."""
    _verifier_demande_en_attente(demande)
    utilisateur = User.objects.select_for_update().get(pk=demande.utilisateur_id)

    demande.statut = StatutDemande.APPROUVEE
    demande.date_traitement = timezone.now()
    demande.traite_par = acteur
    demande.save(update_fields=["statut", "date_traitement", "traite_par"])

    utilisateur.role = RoleUtilisateur.GESTIONNAIRE
    utilisateur.save(update_fields=["role"])
    return demande


@transaction.atomic
def refuser_demande_gestionnaire(demande, *, acteur, motif_refus):
    """Refuse la demande avec un motif obligatoire."""
    _verifier_demande_en_attente(demande)
    motif = (motif_refus or "").strip()
    if not motif:
        raise DemandeGestionnaireError("Le motif de refus est obligatoire.")

    demande.statut = StatutDemande.REFUSEE
    demande.motif_refus = motif
    demande.date_traitement = timezone.now()
    demande.traite_par = acteur
    demande.save(
        update_fields=["statut", "motif_refus", "date_traitement", "traite_par"]
    )
    return demande


def _resume_salle(salle):
    return {
        "id": str(salle.id),
        "nom": salle.nom,
        "type_salle": salle.type_salle,
        "capacite": salle.capacite,
        "tarif_horaire": str(salle.tarif_horaire),
        "ville": salle.ville,
        "est_active": salle.est_active,
        "reservations_total": salle.reservations_total,
        "reservations_actives": salle.reservations_actives,
    }


def _resume_reservation(reservation):
    return {
        "id": str(reservation.id),
        "salle": {
            "id": str(reservation.salle_id),
            "nom": reservation.salle.nom,
            "ville": reservation.salle.ville,
        },
        "etudiant": reservation.etudiant.email,
        "debut": reservation.debut.isoformat() if reservation.debut else None,
        "fin": reservation.fin.isoformat() if reservation.fin else None,
        "statut": reservation.statut,
        "statut_display": reservation.get_statut_display(),
        "tarif_final": (
            str(reservation.tarif_final)
            if reservation.tarif_final is not None
            else None
        ),
        "duree_minutes": reservation.duree_minutes,
    }


def _resume_experience(experience):
    return {
        "id": str(experience.id),
        "poste": experience.poste,
        "entreprise": experience.entreprise,
        "date_debut": (
            experience.date_debut.isoformat() if experience.date_debut else None
        ),
        "date_fin": (experience.date_fin.isoformat() if experience.date_fin else None),
        "description": experience.description,
        "date_creation": experience.date_creation,
    }


def _compteur_reservations(queryset):
    return queryset.aggregate(
        total=Count("id"),
        a_venir=Count("id", filter=Q(statut=StatutReservation.A_VENIR)),
        en_cours=Count("id", filter=Q(statut=StatutReservation.EN_COURS)),
        terminees=Count("id", filter=Q(statut=StatutReservation.TERMINEE)),
        annulees=Count("id", filter=Q(statut=StatutReservation.ANNULEE)),
    )


def construire_fiche_utilisateur(utilisateur):
    """Assemble le profil détaillé et les agrégats d'un utilisateur."""
    salles = (
        utilisateur.salles.annotate(
            reservations_total=Count("reservations"),
            reservations_actives=Count(
                "reservations",
                filter=Q(reservations__statut__in=Reservation.STATUTS_ACTIFS),
            ),
        )
        .order_by("nom")
        .all()
    )

    reservations = (
        Reservation.objects.filter(
            Q(etudiant=utilisateur) | Q(salle__proprietaire=utilisateur)
        )
        .select_related("salle", "etudiant")
        .order_by("-debut")
    )

    demandes = list(utilisateur.demandes_gestionnaire.order_by("-date_demande"))
    demande = demandes[0] if demandes else None
    en_attente = sum(1 for item in demandes if item.statut == StatutDemande.EN_ATTENTE)

    return {
        "id": str(utilisateur.id),
        "email": utilisateur.email,
        "nom": utilisateur.nom,
        "prenom": utilisateur.prenom,
        "role": utilisateur.role,
        "is_active": utilisateur.is_active,
        "is_staff": utilisateur.is_staff,
        "is_superuser": utilisateur.is_superuser,
        "date_creation": utilisateur.date_creation,
        "last_login": utilisateur.last_login,
        "occupation": utilisateur.occupation,
        "adresse": utilisateur.adresse,
        "telephone": utilisateur.telephone,
        "age": utilisateur.age,
        "etudes": utilisateur.etudes,
        "experiences": [
            _resume_experience(experience)
            for experience in utilisateur.experiences.all()
        ],
        "statistiques": {
            "salles": {
                "total": len(salles),
                "actives": sum(1 for salle in salles if salle.est_active),
                "inactives": sum(1 for salle in salles if not salle.est_active),
            },
            "reservations": _compteur_reservations(reservations),
            "demandes_gestionnaire": {
                "total": len(demandes),
                "en_attente": en_attente,
            },
        },
        "salles": [_resume_salle(salle) for salle in salles],
        "reservations_recentes": [
            _resume_reservation(reservation) for reservation in reservations[:10]
        ],
        "demande_gestionnaire": (
            {
                "id": str(demande.id),
                "statut": demande.statut,
                "statut_display": demande.get_statut_display(),
                "motif_refus": demande.motif_refus,
                "date_demande": demande.date_demande,
                "date_traitement": demande.date_traitement,
                "registre_commerce": demande.registre_commerce or None,
            }
            if demande
            else None
        ),
    }


def construire_statistiques_globales():
    """Agrège les indicateurs de la plateforme pour le tableau de bord admin."""
    utilisateurs = User.objects.aggregate(
        total=Count("id"),
        etudiants=Count("id", filter=Q(role=RoleUtilisateur.ETUDIANT)),
        gestionnaires=Count("id", filter=Q(role=RoleUtilisateur.GESTIONNAIRE)),
        admins=Count("id", filter=Q(role=RoleUtilisateur.ADMIN)),
        actifs=Count("id", filter=Q(is_active=True)),
    )
    salles = Salle.objects.aggregate(
        total=Count("id"),
        actives=Count("id", filter=Q(est_active=True)),
        inactives=Count("id", filter=Q(est_active=False)),
    )
    reservations = _compteur_reservations(Reservation.objects.all())
    demandes = DemandeGestionnaire.objects.aggregate(
        total=Count("id"),
        en_attente=Count("id", filter=Q(statut=StatutDemande.EN_ATTENTE)),
        approuvees=Count("id", filter=Q(statut=StatutDemande.APPROUVEE)),
        refusees=Count("id", filter=Q(statut=StatutDemande.REFUSEE)),
    )

    return {
        "utilisateurs": utilisateurs,
        "salles": salles,
        "reservations": reservations,
        "demandes_gestionnaire": demandes,
    }
