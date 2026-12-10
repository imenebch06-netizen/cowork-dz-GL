# AGENTS.md — DZ-Cowork

Guide destiné aux agents (et aux développeurs) travaillant sur ce dépôt.

## Vue d'ensemble

Monorepo de gestion de salles et de réservations.

- `backend/` — API REST Django 6 + Django REST Framework, PostgreSQL (Neon en production).
- `frontend/` — React 19 + Vite + Tailwind CSS v4 + React Router + Axios.
- Applications backend : `accounts`, `salles`, `reservations`.

## Prérequis

- Python 3.14+
- Node.js 22+ et npm 10+
- Une base PostgreSQL accessible via `DATABASE_URL` (Neon en production)

## Backend

```bash
cd backend
cp .env.example .env   # puis renseigner les valeurs
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

- Santé de l'API : `GET /api/health/`
- Documentation Swagger : `/docs/`
- Schéma OpenAPI : `/api/schema/`
- Redoc : `/redoc/`

### Architecture et conventions

- Sens des dépendances obligatoire : `urls` / `views` → `services` → `models`.
- Aucune logique métier complexe dans les vues : elles valident l'entrée,
  appellent un service puis renvoient la réponse HTTP.
- Les services contiennent la logique métier et les accès aux modèles.
- Les serializers REST vivent dans `serializers.py`, les services dans
  `services.py`, à l'intérieur de chaque application.
- Les messages destinés aux utilisateurs sont en français ; le code et les
  noms techniques restent en anglais.
- Authentification JWT via `djangorestframework-simplejwt`.
- Hachage des mots de passe : Argon2 uniquement.
- Ne jamais committer de secret : utiliser `backend/.env` (ignoré) et tenir
  `backend/.env.example` à jour.

## Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Conventions

- ESLint + Prettier : semi-colons, guillemets doubles, indentation de 2 espaces.
- Les appels HTTP sont centralisés dans `src/api/` (instance Axios commune).
- Gérer explicitement les erreurs HTTP (400, 401, 403, 404, 409) avec des
  messages compréhensibles, sans écran blanc.
- Afficher un `Spinner` réutilisable pendant les chargements.
- Le routage SPA est pris en charge par `vercel.json` (rewrite vers
  `index.html`).

## Vérifications avant commit

```bash
# backend/
black --check .
ruff check .

# frontend/
npm run lint
npm run format:check
npm run build
```

## Interdits

- Ne pas versionner `.env`, `venv/`, `node_modules/`, `dist/`, `staticfiles/`.
- Ne pas désactiver ou contourner les linters.
- Ne pas exposer la `SECRET_KEY`, les identifiants de base de données ou les
  jetons JWT dans le code, les logs ou les tests.
