# DOC-06 — Diagramme de déploiement (DZ-Cowork)

> Version finale mise à jour dans le cadre de DOC-10 (#32).

## Diagramme

```mermaid
flowchart LR
    Repo["Dépôt GitHub<br/>(branche main + CI GitHub Actions)"]
    Client["Navigateur<br/>(Client / Utilisateur)"]
    Front["Frontend — Vercel<br/>(React 19 + Vite, build statique)<br/>rewrite SPA : /(.*) → /index.html"]
    API["Backend — Render<br/>(Django 6 + DRF + Gunicorn + WhiteNoise)<br/>/api/..., /docs/, /api/health/"]
    DB[("Base de données — Neon<br/>(PostgreSQL)")]
    Cloud["Cloudinary<br/>(optionnel : photos de salles<br/>et registres de commerce)"]
    Nager["Nager.Date<br/>(optionnel : jours fériés DZ)"]

    Client -->|"HTTPS : pages et assets statiques"| Front
    Front -->|"HTTPS — Axios + JWT Bearer<br/>(VITE_API_URL, CORS restreint)"| API
    API -->|"psycopg 3 / DATABASE_URL<br/>(PostgreSQL, SSL requis)"| DB
    DB -->|"Réponses SQL"| API
    API -->|"JSON (200 / 201 / 400 / 401 / 403 / 404 / 409 / 5xx)"| Front
    Front -->|"Rendu React<br/>(React Router)"| Client

    API -.->|"HTTPS optionnel<br/>(upload images et registres)"| Cloud
    API -.->|"HTTPS optionnel (timeout 3 s)<br/>cache 24 h + repli JSON local"| Nager

    Repo -->|"push main : CI puis déploiement automatique"| Front
    Repo -->|"push main : Blueprint render.yaml<br/>collectstatic + migrate + Gunicorn"| API
```

## Explication

Le diagramme décrit la topologie de déploiement finale de DZ-Cowork :

| Composant | Hébergement / emplacement | Rôle |
| --- | --- | --- |
| Client | Navigateur de l'utilisateur | Accède à l'application en HTTPS via Vercel. |
| Frontend | **Vercel** | Sert le bundle statique React 19 + Vite généré par `npm run build` ; le rewrite SPA est défini dans `frontend/vercel.json`. |
| API | **Render** | Exécute Django 6 + Django REST Framework derrière Gunicorn ; WhiteNoise sert les fichiers statiques (admin, Swagger). |
| Base de données | **Neon** (PostgreSQL) | Stocke les comptes, salles, équipements, réservations et jours fériés. |
| CI/CD | **GitHub Actions** | Vérifie le backend et le frontend à chaque push/PR ; Render et Vercel redéploient depuis `main`. |
| Cloudinary | Service externe optionnel | Héberge les photos de salles et les registres de commerce (PDF/images) si les trois variables Cloudinary sont configurées ; sinon les uploads renvoient `503` sans écriture sur le disque éphémère Render. |
| Nager.Date | API publique optionnelle | Fournit les jours fériés fixes algériens ; en cas d'échec ou de timeout, le backend bascule sur le fichier local `jours_feries_dz.json`. |

## Flux et protocoles

1. **Client → Frontend (Vercel)** : chargement de `index.html`, du bundle
   JavaScript et des assets en HTTPS. Toute URL profonde est réécrite vers
   `/index.html` pour être prise en charge par React Router.
2. **Frontend → API (Render)** : appels HTTPS centralisés dans `frontend/src/api/`
   (instance Axios commune) vers `VITE_API_URL`. Les requêtes protégées portent
   un jeton `Authorization: Bearer <access>`. Le CORS est limité aux origines
   déclarées dans `CORS_ALLOWED_ORIGINS` (frontend Vercel et environnements
   locaux).
3. **API → Base de données (Neon)** : Django se connecte à PostgreSQL via
   `DATABASE_URL` avec le pilote `psycopg` 3 (`psycopg[binary]`). Les migrations
   sont appliquées automatiquement à chaque build Render
   (`python manage.py migrate`).
4. **API → Frontend** : réponses JSON. Le client HTTP gère explicitement les
   codes `400`, `401`, `403`, `404`, `409`, `5xx` et les erreurs réseau, avec
   renouvellement du jeton d'accès via `/api/auth/refresh/`.
5. **API → Cloudinary (optionnel)** : `POST /api/salles/<id>/images/upload/`
   envoie l'image vers Cloudinary puis enregistre son URL sécurisée. Le dépôt
   d'un registre de commerce (`POST /api/demandes-gestionnaire/`) envoie le
   fichier vers Cloudinary (`resource_type=raw` pour un PDF, `image` sinon) et
   n'enregistre que son URL HTTPS en base. Sans configuration Cloudinary, ces
   endpoints répondent `503` sans empêcher le démarrage de l'API.
6. **API → Nager.Date (optionnel)** : lors de la première demande de jours
   fériés d'une année, le backend interroge Nager.Date avec un timeout court,
   met le résultat en cache 24 h et conserve les dates locales en repli. Le
   calcul de disponibilité et la réservation ne dépendent jamais du réseau
   externe.

## Configuration et secrets

| Plateforme | Variables / fichiers | Rôle |
| --- | --- | --- |
| Vercel | `VITE_API_URL` | URL publique de l'API Render, intégrée au bundle au build. |
| Render | `SECRET_KEY` | Générée par Render ; obligatoire au démarrage de Django. |
| Render | `DEBUG=False` | Active les réglages de sécurité de production (proxy HTTPS, cookies sécurisés, rendu JSON seul). |
| Render | `DATABASE_URL` | Chaîne de connexion Neon, saisie dans Render et jamais versionnée. |
| Render | `CORS_ALLOWED_ORIGINS` | Origines frontend autorisées, séparées par des virgules. |
| Render | `PYTHON_VERSION=3.12.7` | Version Python du service Render. |
| Render | `CLOUDINARY_*` (optionnel) | Active l'upload des photos de salles et des registres de commerce. |
| Neon | Chaîne de connexion PostgreSQL | Base de production ; secret stocké dans Neon/Render. |
| GitHub | `.github/workflows/ci.yml` | CI : `black`, `ruff`, `pytest`, ESLint, Prettier, build Vite. |

Le Blueprint `render.yaml` déclare la commande de build
(`pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`),
la commande de démarrage Gunicorn et la sonde `healthCheckPath: /api/health/`.
La procédure détaillée se trouve dans [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

## Règle de routage SPA (`frontend/vercel.json`)

La redirection `/(.*) → /index.html` (réécriture SPA) est indispensable : React
Router gère les routes côté client (`/login`, `/register`, `/salle/...`,
`/gestion`, etc.). Sans cette règle, un rafraîchissement ou une arrivée directe
sur une URL profonde provoquerait une erreur 404 sur Vercel, car le fichier
statique correspondant n'existe pas sur le disque.

## Santé de l'API et cold start

`GET /api/health/` vérifie que le service Render répond (utilisé par Render
comme health check et par le frontend pour détecter le réveil de l'API). Sur
l'offre gratuite, Render peut s'endormir après inactivité : le frontend affiche
un bandeau de démarrage à froid dès 6 secondes, applique un timeout de 15
secondes et conserve la session en cas d'erreur transitoire afin d'éviter une
déconnexion intempestive.

## Vérifications de production

| Ressource | URL |
| --- | --- |
| Application | https://dz-cowork-frontend.vercel.app |
| Santé de l'API | https://dz-cowork-api-imenebch06.onrender.com/api/health/ |
| Swagger | https://dz-cowork-api-imenebch06.onrender.com/docs/ |
| Schéma OpenAPI | https://dz-cowork-api-imenebch06.onrender.com/api/schema/ |
| ReDoc | https://dz-cowork-api-imenebch06.onrender.com/redoc/ |
