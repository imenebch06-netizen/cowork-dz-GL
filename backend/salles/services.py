"""Logique métier des salles : validation et upload d'images vers Cloudinary."""

import os

import cloudinary
import cloudinary.uploader
from django.conf import settings
from django.db import IntegrityError, transaction
from rest_framework import status

from .models import ImageSalle

TAILLE_MAX_IMAGE_OCTETS = 5 * 1024 * 1024  # 5 Mo
DOSSIER_CLOUDINARY = "dz-cowork/salles"

FORMATS_IMAGE = {
    "jpeg": {"mime": "image/jpeg", "extensions": {"jpg", "jpeg"}},
    "png": {"mime": "image/png", "extensions": {"png"}},
    "webp": {"mime": "image/webp", "extensions": {"webp"}},
}
EXTENSIONS_AUTORISEES = {
    extension for config in FORMATS_IMAGE.values() for extension in config["extensions"]
}
MIMES_AUTORISES = {config["mime"] for config in FORMATS_IMAGE.values()}

MESSAGE_FORMAT = "Format non pris en charge : utilisez une image JPEG, PNG ou WEBP."


class ImageUploadError(Exception):
    """Erreur contrôlée renvoyée par l'endpoint d'upload (HTTP + message FR)."""

    def __init__(self, code_http, detail=None, erreurs_champs=None):
        super().__init__(detail or "Erreur lors de l'envoi de l'image.")
        self.code_http = code_http
        self.detail = detail
        self.erreurs_champs = erreurs_champs or {}


def _detectar_format_reel(entete):
    """Déduit le format d'une image de sa signature binaire (magic bytes)."""
    if entete.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if entete.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(entete) >= 12 and entete[:4] == b"RIFF" and entete[8:12] == b"WEBP":
        return "webp"
    return None


def valider_fichier_image(fichier):
    """Valide la présence, la taille, le MIME, l'extension et la signature."""
    if fichier is None or not hasattr(fichier, "read"):
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={"image": "Sélectionnez un fichier image."},
        )

    taille = getattr(fichier, "size", None)
    if taille is not None:
        if taille == 0:
            raise ImageUploadError(
                status.HTTP_400_BAD_REQUEST,
                erreurs_champs={"image": "Le fichier image est vide."},
            )
        if taille > TAILLE_MAX_IMAGE_OCTETS:
            raise ImageUploadError(
                status.HTTP_400_BAD_REQUEST,
                erreurs_champs={
                    "image": "Le fichier dépasse la taille maximale de 5 Mo."
                },
            )

    mime = (getattr(fichier, "content_type", "") or "").split(";")[0].strip().lower()
    if mime not in MIMES_AUTORISES:
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={"image": MESSAGE_FORMAT},
        )

    nom = getattr(fichier, "name", "") or ""
    extension = os.path.splitext(nom)[1].lstrip(".").lower()
    if extension not in EXTENSIONS_AUTORISEES:
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={"image": MESSAGE_FORMAT},
        )

    entete = fichier.read(12)
    fichier.seek(0)
    format_reel = _detectar_format_reel(entete)
    if format_reel is None:
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={
                "image": (
                    "Le fichier ne semble pas être une image JPEG, PNG ou WEBP valide."
                )
            },
        )

    config = FORMATS_IMAGE[format_reel]
    if mime != config["mime"] or extension not in config["extensions"]:
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={
                "image": (
                    "Le format du fichier ne correspond pas à son contenu "
                    "(JPEG, PNG ou WEBP uniquement)."
                )
            },
        )


def _configurer_cloudinary():
    cloud_name = getattr(settings, "CLOUDINARY_CLOUD_NAME", "")
    api_key = getattr(settings, "CLOUDINARY_API_KEY", "")
    api_secret = getattr(settings, "CLOUDINARY_API_SECRET", "")
    if not (cloud_name and api_key and api_secret):
        raise ImageUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "L'hébergement des images (Cloudinary) n'est pas configuré. "
                "Veuillez contacter l'administrateur."
            ),
        )

    cloudinary.config(
        cloud_name=cloud_name,
        api_key=api_key,
        api_secret=api_secret,
        secure=True,
    )


def envoyer_vers_cloudinary(fichier):
    """Envoie le fichier validé dans `dz-cowork/salles` et retourne son URL HTTPS."""
    _configurer_cloudinary()
    try:
        resultat = cloudinary.uploader.upload(
            fichier,
            folder=DOSSIER_CLOUDINARY,
            resource_type="image",
        )
    except Exception as exc:
        raise ImageUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="L'envoi de l'image vers Cloudinary a échoué. Veuillez réessayer.",
        ) from exc

    url = resultat.get("secure_url") if isinstance(resultat, dict) else None
    if not isinstance(url, str) or not url.startswith("https://") or len(url) > 500:
        raise ImageUploadError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Cloudinary n'a pas renvoyé d'URL d'image exploitable. "
                "Veuillez réessayer."
            ),
        )
    return url


def upload_image_salle(salle, fichier, legende="", est_principale=False):
    """Valide, envoie vers Cloudinary puis enregistre l'ImageSalle associée."""
    valider_fichier_image(fichier)
    url = envoyer_vers_cloudinary(fichier)

    try:
        with transaction.atomic():
            if est_principale:
                ImageSalle.objects.filter(salle=salle, est_principale=True).update(
                    est_principale=False
                )
            return ImageSalle.objects.create(
                salle=salle,
                url=url,
                legende=legende or "",
                est_principale=est_principale,
            )
    except IntegrityError as exc:
        raise ImageUploadError(
            status.HTTP_400_BAD_REQUEST,
            erreurs_champs={
                "est_principale": "Cette salle possède déjà une image principale."
            },
        ) from exc
