# DZ-Cowork

[![CI DZ-Cowork](https://github.com/imenebch06-netizen/cowork-dz-GL/actions/workflows/ci.yml/badge.svg)](https://github.com/imenebch06-netizen/cowork-dz-GL/actions/workflows/ci.yml)

Plateforme de gestion et de réservation de salles.

## Présentation

DZ-Cowork permet de consulter les salles disponibles, de réserver un créneau
et de gérer les réservations selon le rôle de l'utilisateur.

- **Backend** : Django 6, Django REST Framework, PostgreSQL (Neon), JWT.
- **Frontend** : React 19, Vite, Tailwind CSS v4, React Router, Axios.
- **CI** : GitHub Actions pour vérifier la qualité du backend et du frontend.

## Équipe

| Membre   | Nom         | Rôle        |
| -------- | ----------- | ----------- |
| Membre A | À compléter | À compléter |
| Membre B | À compléter | À compléter |
| Membre C | À compléter | À compléter |

## Liens

| Ressource                   | Lien                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| Documentation API (Swagger) | [Swagger](https://dz-cowork-api-imenebch06.onrender.com/docs/)       |
| API déployée                | [API Render](https://dz-cowork-api-imenebch06.onrender.com/api/health/) |
| Application déployée        | [DZ-Cowork](https://dz-cowork-frontend.vercel.app)                    |
| Suivi du projet (Kanban)    | [Tableau Kanban](https://github.com/users/imenebch06-netizen/projects/1) |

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

L'API est disponible sur `http://localhost:8000`.
La documentation Swagger est accessible sur `http://localhost:8000/docs/`.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

L'application est disponible sur `http://localhost:5173`.

## Qualité et CI

Le workflow `CI DZ-Cowork` s'exécute sur chaque `push` et `pull_request` vers
la branche `main`.

- **Backend** : `black --check .`, `ruff check .` et `pytest`.
- **Frontend** : `npm ci`, `npm run lint`, `npm run format:check` et
  `npm run build`.

Pour reproduire ces vérifications en local :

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
