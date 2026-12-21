# DOC-06 — Diagramme de déploiement (DZ-Cowork)

## Diagramme

```mermaid
flowchart LR
    Client["Navigateur<br/>(Client / Utilisateur)"]
    Front["Frontend — Vercel<br/>(React 19 + Vite, fichiers statiques)<br/>rewrite SPA : /(.*) → /index.html"]
    API["Backend — Render<br/>(Django 6 + DRF + Gunicorn)<br/>API REST : /api/..."]
    DB[("Base de données — Neon<br/>(PostgreSQL)")]

    Client -->|"HTTPS (requêtes HTTP)"| Front
    Front -->|"HTTPS — Appels API Axios<br/>(VITE_API_URL, CORS restreint)"| API
    API -->|"psycopg2 / DATABASE_URL"| DB
    DB -->|"Réponses (JSON)"| API
    API -->|"JSON (200 / 401 / 403 / 404 / 409)"| Front
    Front -->|"Rendu React<br/>(Router SPA)"| Client
```

## Explication

Le diagramme décrit la topologie de déploiement de DZ-Cowork en v1 :

| Composant | Hébergement | Rôle |
| --- | --- | --- |
| Client | Poste local (navigateur) | Accède à l'application via HTTPS. |
| Frontend | **Vercel** | Sert le bundle statique React 19 + Vite génifié par `npm run build`. |
| API | **Render** | Exécute Django 6 + Django REST Framework derrière Gunicorn. |
| Base de données | **Neon** (PostgreSQL) | Stocke les données (salles, réservations, comptes). |

### Échanges

1. **Client → Frontend** : le navigateur charge `index.html` et le bundle JavaScript
   de Vercel.
2. **Frontend → API** : les appels HTTP sont centralisés dans `src/api/`
   (instance Axios commune) et ciblent `VITE_API_URL`. CORS est restreint aux
   origines autorisées.
3. **API → Base de données** : Django se connecte à PostgreSQL via `DATABASE_URL`.
4. **API → Frontend** : réponses JSON ; le frontend gère explicitement les codes
   400, 401, 403, 404 et 409 avec des messages compréhensibles.

### Règle de routage SPA (`frontend/vercel.json`)

La redirection `/(.*) → /index.html` (réécriture SPA) est indispensable : React
Router gère les routes côté client (`/login`, `/register`, `/salle/...`). Sans
cette règle, un rafraîchissement ou une arrivée directe sur une URL profonde
provoquerait une erreur 404 sur Vercel, car le fichier statique correspondant
n'existe pas sur le disque.

### Santé de l'API

`GET /api/health/` permet de vérifier que le service est up (utile pour le
démarrage à froid de Render et pour le monitoring CI/CD).
