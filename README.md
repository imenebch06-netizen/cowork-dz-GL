# DZ-Cowork

[![CI DZ-Cowork](https://github.com/imenebch06-netizen/cowork-dz-GL/actions/workflows/ci.yml/badge.svg)](https://github.com/imenebch06-netizen/cowork-dz-GL/actions/workflows/ci.yml)
[![Django](https://img.shields.io/badge/Django-6.0-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Render](https://img.shields.io/badge/Render-déployé-46E3B7?logo=render&logoColor=black)](https://render.com/)
[![Vercel](https://img.shields.io/badge/Vercel-déployé-000000?logo=vercel&logoColor=white)](https://vercel.com/)

Plateforme de gestion et de réservation de salles de coworking.

## Présentation

DZ-Cowork permet de consulter les salles disponibles, de réserver un créneau et
de gérer les réservations selon le rôle de l'utilisateur :

- **Étudiant / client** : consulter les salles, réserver un créneau et gérer
  ses propres réservations.
- **Gestionnaire** : gérer ses salles et suivre les réservations associées.
- **Administrateur** : administrer les comptes, les demandes de gestionnaire et
  consulter les indicateurs de la plateforme.

### Stack technique

- **Backend** : Django 6, Django REST Framework, PostgreSQL (Neon), JWT
  (`djangorestframework-simplejwt`), Argon2, drf-spectacular, Gunicorn,
  WhiteNoise.
- **Frontend** : React 19, Vite, Tailwind CSS v4, React Router, Axios.
- **Tests et qualité** : pytest, Black, Ruff, ESLint, Prettier, GitHub Actions.
- **Déploiement** : Neon (base), Render (API), Vercel (frontend).

## Équipe

| Membre   | Nom             | Périmètre                              | GitHub                                                      |
| -------- | --------------- | -------------------------------------- | ----------------------------------------------------------- |
| Membre A | Sawsen Aouzellag | Salles, disponibilités et jours fériés | [@aouzellagsawsen-dot](https://github.com/aouzellagsawsen-dot) |
| Membre B | Mounia Chelouah | Réservations                           | [@mouniachelouah](https://github.com/mouniachelouah)         |
| Membre C | Imene Bouchareb | Comptes, sécurité et plateforme        | [@imenebch06-netizen](https://github.com/imenebch06-netizen) |

## Liens

| Ressource                   | Lien                                                                     |
| --------------------------- | ------------------------------------------------------------------------ |
| Application déployée        | [dz-cowork-frontend.vercel.app](https://dz-cowork-frontend.vercel.app)   |
| API déployée (santé)        | [API Render](https://dz-cowork-api-imenebch06.onrender.com/api/health/)  |
| Documentation API (Swagger) | [Swagger](https://dz-cowork-api-imenebch06.onrender.com/docs/)           |
| Schéma OpenAPI              | [OpenAPI](https://dz-cowork-api-imenebch06.onrender.com/api/schema/)     |
| Documentation ReDoc         | [ReDoc](https://dz-cowork-api-imenebch06.onrender.com/redoc/)            |
| Suivi du projet (Kanban)    | [Tableau Kanban](https://github.com/users/imenebch06-netizen/projects/1) |
| Guide de déploiement        | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)                               |

## Comptes de démonstration

Les données de démonstration sont créées par la commande `seed` (application
`salles`). Le mot de passe commun est `Demo1234!`.

| Rôle           | E-mail                      |
| -------------- | --------------------------- |
| Administrateur | `admin@dzcowork.dz`         |
| Gestionnaire   | `gestionnaire@dzcowork.dz`  |
| Étudiant       | `etudiant@univ-bejaia.dz`   |
| Client         | `client@example.com`        |

> Ces comptes et ce mot de passe sont publics et réservés à la démonstration.
> Ne pas les utiliser avec des données réelles.

## Installation locale

### Prérequis

- Python 3.14+
- Node.js 22+
- npm 10+
- PostgreSQL ou une base Neon

### Backend

```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Renseigner au minimum `SECRET_KEY` dans `backend/.env`. Sans `DATABASE_URL`,
Django utilise SQLite en local (`backend/db.sqlite3`). Pour utiliser Neon,
renseigner la chaîne PostgreSQL dans `DATABASE_URL`.

- API locale : `http://localhost:8000`
- Santé de l'API : `http://localhost:8000/api/health/`
- Documentation Swagger : `http://localhost:8000/docs/`
- Schéma OpenAPI : `http://localhost:8000/api/schema/`
- ReDoc : `http://localhost:8000/redoc/`

Pour charger les données de démonstration en local :

```bash
python manage.py seed
```

La commande est idempotente. Pour l'exécuter sur Neon, voir
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Avec `VITE_API_URL=http://localhost:8000` dans `frontend/.env`, l'application
est disponible sur `http://localhost:5173`.

### Variables d'environnement

Les fichiers `.env` ne sont jamais versionnés. Les modèles à jour sont :

- [`backend/.env.example`](backend/.env.example) : `SECRET_KEY`, `DEBUG`,
  `ALLOWED_HOSTS`, `DATABASE_URL`, `CORS_ALLOWED_ORIGINS`,
  `CSRF_TRUSTED_ORIGINS`, durées JWT et variables Cloudinary optionnelles.
- [`frontend/.env.example`](frontend/.env.example) : `VITE_API_URL`.

## Tests et qualité

```bash
# Backend
cd backend
black --check .
ruff check .
pytest

# Frontend
cd frontend
npm run lint
npm run format:check
npm run build
```

Le workflow GitHub Actions `.github/workflows/ci.yml` exécute ces vérifications
sur chaque `push` et `pull_request` vers `main`.

## Déploiement

L'application est déployée en production avec :

- **Vercel** pour le frontend React/Vite (rewrite SPA via
  `frontend/vercel.json`) ;
- **Render** pour l'API Django/Gunicorn, configurée par le Blueprint
  `render.yaml` ;
- **Neon** pour la base PostgreSQL.

La procédure complète (variables, CORS, migrations, seed, vérifications et
dépannage) est décrite dans [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Structure du dépôt

```text
.
├── backend/
│   ├── accounts/        # Comptes, authentification JWT, rôles et permissions
│   ├── salles/          # Salles, équipements, jours fériés, commande seed
│   ├── reservations/    # Réservations, tarification, statuts et quota
│   ├── config/          # Réglages Django, URLs, WSGI/ASGI
│   └── tests/           # Tests transverses
├── frontend/
│   ├── src/api/         # Client Axios, gestion des erreurs HTTP
│   ├── src/context/     # Authentification et session
│   ├── src/components/  # Composants UI partagés
│   ├── src/pages/       # Pages publiques, étudiant, gestionnaire, admin
│   └── vercel.json      # Rewrite SPA
├── docs/                # UML, rapports, charte, guide de déploiement
├── .github/workflows/   # CI GitHub Actions
├── render.yaml          # Blueprint Render
└── AGENTS.md            # Conventions de développement
```

## Documentation

| Document | Contenu |
| --- | --- |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Guide de déploiement Neon / Render / Vercel (DOC-11) |
| [`docs/ADR.md`](docs/ADR.md) | Décisions d'architecture (ADR-001 à ADR-003) |
| [`docs/SPRINT_1.md`](docs/SPRINT_1.md) | Rapport de sprint 1 (DOC-07) |
| [`docs/charte-graphique.md`](docs/charte-graphique.md) | Charte graphique du produit |
| [`docs/DOC-01-cas-utilisation.md`](docs/DOC-01-cas-utilisation.md) | Diagramme UML des cas d'utilisation |
| [`docs/DOC-02-classes.md`](docs/DOC-02-classes.md) | Diagramme UML des classes |
| [`docs/uml/deploiement.md`](docs/uml/deploiement.md) | Diagramme de déploiement |
| [`docs/uml/sequence.md`](docs/uml/sequence.md) | Diagramme de séquence |
| [`docs/uml/etats_transitions.md`](docs/uml/etats_transitions.md) | Diagramme d'états-transitions |
| [`docs/uml/activite.md`](docs/uml/activite.md) | Diagramme d'activité |
| [`docs/contrat-est-ferie.md`](docs/contrat-est-ferie.md) | Contrat `est_ferie(date_cible)` avec les jours fériés |

## Sécurité

- Mots de passe hachés avec **Argon2 uniquement**.
- Authentification par **JWT** (`Authorization: Bearer <access>`), avec
  renouvellement du jeton d'accès.
- Contrôle d'accès par rôle (RBAC) et vérification d'appartenance des
  ressources.
- CORS restreint aux origines autorisées (`CORS_ALLOWED_ORIGINS`).
- Aucun secret versionné : utiliser `backend/.env` et `frontend/.env`, et tenir
  les fichiers `.env.example` à jour sans valeurs sensibles.
- En cas d'exposition suspectée d'un secret (par exemple une ancienne chaîne de
  connexion dans l'historique Git), réinitialiser immédiatement les
  identifiants concernés.
