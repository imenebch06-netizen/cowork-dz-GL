"""Configuration Django du backend DZ-Cowork.

Les valeurs sensibles ou dépendantes de l'environnement sont lues depuis le
fichier ``.env`` (voir ``backend/.env.example``).
"""

import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


def env(name, default=None):
    """Retourne la valeur brute d'une variable d'environnement."""
    return os.getenv(name, default)


def env_bool(name, default=False):
    """Interprète une variable d'environnement booléenne."""
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    """Découpe une variable d'environnement séparée par des virgules."""
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


DURATION_UNITS = {
    "s": 1,
    "m": 60,
    "h": 3600,
    "d": 86400,
    "w": 604800,
}


def parse_jwt_duration(value):
    """Convertit une durée de type ``5m`` ou ``1d`` en ``timedelta``."""
    raw = str(value).strip().lower()
    if not raw:
        raise ImproperlyConfigured("La durée JWT ne peut pas être vide.")

    unit = raw[-1]
    if unit in DURATION_UNITS:
        number = raw[:-1]
        seconds_per_unit = DURATION_UNITS[unit]
    else:
        number = raw
        seconds_per_unit = 1

    try:
        amount = int(number)
    except ValueError as error:
        raise ImproperlyConfigured(
            f"Durée JWT invalide : {value!r}. Utilisez par exemple '5m' ou '1d'."
        ) from error

    if amount <= 0:
        raise ImproperlyConfigured("La durée JWT doit être strictement positive.")

    return timedelta(seconds=amount * seconds_per_unit)


def database_config(database_url):
    """Construit la configuration Django depuis une URL PostgreSQL."""
    parsed = urlparse(database_url)
    if parsed.scheme not in {"postgres", "postgresql"}:
        raise ImproperlyConfigured(
            "DATABASE_URL doit utiliser le schéma postgres:// ou postgresql://."
        )

    options = {
        key: values[0] for key, values in parse_qs(parsed.query).items() if values
    }

    config = {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(parsed.path.lstrip("/")),
        "USER": unquote(parsed.username or ""),
        "PASSWORD": unquote(parsed.password or ""),
        "HOST": parsed.hostname or "",
        "PORT": str(parsed.port) if parsed.port else "",
    }
    if options:
        config["OPTIONS"] = options
    return config


DEBUG = env_bool("DEBUG", False)

SECRET_KEY = env("SECRET_KEY")
if not SECRET_KEY:
    raise ImproperlyConfigured(
        "La variable d'environnement SECRET_KEY est obligatoire. "
        "Copiez backend/.env.example vers backend/.env et renseignez-la."
    )

ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")

# Application definition

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    "drf_spectacular",
    "django.contrib.postgres",
    "accounts",
    "salles",
    "reservations",
]

# Modèle utilisateur personnalisé (e-mail comme identifiant, rôles DZ-Cowork).
AUTH_USER_MODEL = "accounts.User"

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Database
# https://docs.djangoproject.com/en/6.0/ref/settings/#databases

DATABASE_URL = env("DATABASE_URL")
if DATABASE_URL:
    DATABASES = {"default": database_config(DATABASE_URL)}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# Password validation
# https://docs.djangoproject.com/en/6.0/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        ),
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

# Argon2 uniquement : aucun repli sur PBKDF2.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
]

# Internationalization
# https://docs.djangoproject.com/en/6.0/topics/i18n/

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.0/howto/static-files/

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}

# Aucun fichier utilisateur n'est écrit sur le disque du serveur : les photos
# de salles et les registres de commerce sont hébergés sur Cloudinary.
# Cloudinary : lecture optionnelle (aucun secret en dur, aucun échec au démarrage
# si les variables sont absentes). Les uploads (photos de salles et registres de
# commerce) renvoient 503 tant qu'elles manquent.
CLOUDINARY_CLOUD_NAME = env("CLOUDINARY_CLOUD_NAME", "")
CLOUDINARY_API_KEY = env("CLOUDINARY_API_KEY", "")
CLOUDINARY_API_SECRET = env("CLOUDINARY_API_SECRET", "")

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS : le front local et l'URL Vercel de production sont fournis par l'env.

CORS_ALLOWED_ORIGINS = env_list(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:5174",
)

CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS", "")

# Render expose automatiquement le nom de domaine public du service.
RENDER_EXTERNAL_HOSTNAME = env("RENDER_EXTERNAL_HOSTNAME")
if RENDER_EXTERNAL_HOSTNAME:
    if RENDER_EXTERNAL_HOSTNAME not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)
    RENDER_ORIGIN = f"https://{RENDER_EXTERNAL_HOSTNAME}"
    if RENDER_ORIGIN not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(RENDER_ORIGIN)

# Django REST Framework

if DEBUG:
    DEFAULT_RENDERER_CLASSES = (
        "rest_framework.renderers.JSONRenderer",
        "rest_framework.renderers.BrowsableAPIRenderer",
    )
else:
    DEFAULT_RENDERER_CLASSES = ("rest_framework.renderers.JSONRenderer",)

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_RENDERER_CLASSES": DEFAULT_RENDERER_CLASSES,
}

# JWT : les durées sont configurables par l'environnement.

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": parse_jwt_duration(
        env("SIMPLE_JWT_ACCESS_TOKEN_LIFETIME", "5m")
    ),
    "REFRESH_TOKEN_LIFETIME": parse_jwt_duration(
        env("SIMPLE_JWT_REFRESH_TOKEN_LIFETIME", "1d")
    ),
    "AUTH_HEADER_TYPES": ("Bearer",),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": False,
}

# Documentation OpenAPI (drf-spectacular)

SPECTACULAR_SETTINGS = {
    "TITLE": "DZ-Cowork API",
    "DESCRIPTION": (
        "API REST de gestion des salles de coworking et des réservations.\n\n"
        "**Authentification** : les routes protégées attendent un jeton JWT "
        "(`Authorization: Bearer <access>`), obtenu via `POST /api/auth/login/` "
        "et renouvelé via `POST /api/auth/refresh/`.\n\n"
        "Les messages d'erreur destinés aux utilisateurs sont en français."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "TAGS": [
        {
            "name": "Authentification",
            "description": "Inscription, connexion, renouvellement et profil.",
        },
        {
            "name": "Salles",
            "description": (
                "Consultation publique des salles actives et CRUD réservé aux "
                "gestionnaires propriétaires."
            ),
        },
        {
            "name": "Équipements",
            "description": "Catalogue des équipements, en lecture seule.",
        },
        {
            "name": "Utilisateurs",
            "description": (
                "Gestion des comptes (liste, création, modification, "
                "suppression), réservée au personnel d'administration."
            ),
        },
        {
            "name": "Demandes gestionnaire",
            "description": (
                "Dépôt du registre de commerce et instruction des demandes "
                "pour devenir gestionnaire."
            ),
        },
        {
            "name": "Administration",
            "description": "Indicateurs globaux de la plateforme.",
        },
        {
            "name": "Réservations",
            "description": (
                "Création, aperçu tarifaire et consultation des réservations "
                "par les étudiants, les gestionnaires et les administrateurs."
            ),
        },
        {
            "name": "Santé",
            "description": "Sonde de disponibilité de l'API.",
        },
    ],
}

# Sécurité en production (Render sert l'application derrière un proxy HTTPS).

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
