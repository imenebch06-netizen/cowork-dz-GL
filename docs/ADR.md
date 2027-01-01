# Architecture Decision Records — DZ-Cowork

Ce document regroupe les décisions d'architecture structurantes de DZ-Cowork.
Chaque décision suit le format **Contexte → Décision → Alternatives →
Conséquences** et renvoie aux fichiers qui l'implémentent.

| ADR | Sujet | Membre | Statut |
| --- | --- | --- | --- |
| ADR-001 | Modélisation et concurrence | Membre B | À compléter |
| ADR-002 | Intégration externe et performance | Membre A | À compléter |
| ADR-003 | Sécurité et déploiement | Membre C | Accepté |

## ADR-001 — Modélisation et concurrence

> Section attribuée au **Membre B** (réservations : modèle, contrainte
> d'exclusion anti-chevauchement, quota de réservations actives et
> transitions d'état). À compléter dans ce fichier.

## ADR-002 — Intégration externe et performance

> Section attribuée au **Membre A** (salles et disponibilités : import et cache
> des jours fériés, recherche de disponibilité et index). À compléter dans ce
> fichier.

## ADR-003 — Sécurité et déploiement

| Champ | Valeur |
| --- | --- |
| Statut | Accepté |
| Porteur | Membre C (comptes, sécurité et plateforme) |
| Sprint | Sprint 2 |

### Contexte

DZ-Cowork est une plateforme de réservation de salles développée par une
équipe de trois personnes, sans infrastructure dédiée ni budget d'exploitation.
L'application doit pourtant être accessible en ligne pendant la soutenance et
manipuler des comptes, des rôles, des salles et des réservations.

Le système est composé d'une API REST Django 6 / Django REST Framework et d'un
frontend React 19 / Vite séparé. Il fallait donc choisir :

- un hébergement permettant de déployer rapidement le frontend, l'API et une
  base PostgreSQL sans administrer de serveur ;
- un mécanisme d'authentification adapté à une SPA découplée ;
- des règles d'autorisation vérifiables côté serveur ;
- une gestion des secrets et des erreurs compatible avec des hébergements
  gratuits, y compris le démarrage à froid de l'API.

### Décision

#### 1. Déploiement sur services managés

Nous déployons les trois composants sur des services distincts :

- **Frontend** : Vercel sert le bundle statique produit par `npm run build`.
  Le rewrite SPA `/(.*) → /index.html` est défini dans `frontend/vercel.json`
  pour que les routes React Router fonctionnent au rechargement.
- **Backend** : Render exécute Django 6 derrière Gunicorn, décrit par le
  Blueprint `render.yaml`. La commande de build installe les dépendances,
  collecte les fichiers statiques avec WhiteNoise et applique les migrations
  (`python manage.py migrate`). Le service expose `/api/health/` comme sonde.
- **Base de données** : Neon fournit PostgreSQL via `DATABASE_URL`. Le schéma
  est recréé par les migrations Django, et les données de démonstration sont
  chargées par la commande idempotente `seed`.

Les secrets (`SECRET_KEY`, `DATABASE_URL`) sont saisis uniquement dans les
tableaux de bord Render/Neon et ne sont jamais versionnés. Les variables non
sensibles, comme `CORS_ALLOWED_ORIGINS`, sont centralisées dans `render.yaml`.

#### 2. Sécurité applicative

- **Mots de passe** : hachage **Argon2 uniquement**
  (`PASSWORD_HASHERS`), sans repli sur PBKDF2.
- **Authentification** : JWT Bearer émis par `POST /api/auth/login/` avec un
  jeton d'accès court (`5m` par défaut) et un jeton de rafraîchissement
  (`1d` par défaut). Le frontend renouvelle automatiquement l'access token via
  `/api/auth/refresh/` ; une coupure réseau ou un cold start ne déconnecte pas
  l'utilisateur, seul un `401` définitif purge la session.
- **Autorisations** : permissions DRF centralisées dans
  `backend/accounts/permissions.py` (`require_role`, `IsAdmin`, `IsStaff`,
  `IsOwner`, `IsGestionnaireOwner`). Les vues vérifient le rôle et, pour les
  ressources concernées, l'appartenance au propriétaire ; les erreurs
  renvoient `401` ou `403` avec des messages en français.
- **Transport et navigateur** : HTTPS est fourni par Render et Vercel ;
  `DEBUG=False` active `SECURE_PROXY_SSL_HEADER` et les cookies sécurisés.
  CORS est restreint aux origines autorisées (`CORS_ALLOWED_ORIGINS`) et
  `CSRF_TRUSTED_ORIGINS` est complété automatiquement avec l'hôte Render.
- **Frontend** : le client Axios unique applique un timeout, gère les erreurs
  `400/401/403/404/409/5xx` de manière homogène et affiche un bandeau de
  démarrage à froid lorsque l'API tarde ou est indisponible.
- **Fichiers uploadés** : aucun fichier utilisateur n'est écrit sur le disque
  éphémère de Render. Les photos de salles et les registres de commerce sont
  envoyés vers Cloudinary, qui renvoie une URL HTTPS stockée en base ; sans
  configuration Cloudinary, les endpoints concernés répondent `503`.

#### 3. Exploitation et reproductibilité

- CI GitHub Actions sur chaque push/PR : `black`, `ruff`, `pytest`,
  `eslint`, `prettier` et `npm run build`.
- Déploiement automatique de `main` vers Vercel et Render.
- Procédure complète, variables et checklist de vérification documentées dans
  [`docs/DEPLOYMENT.md`](DEPLOYMENT.md).
- Les comptes de démonstration utilisent un mot de passe public connu
  (`Demo1234!`) et sont réservés à la démo ; ils ne doivent pas contenir de
  données réelles.

### Alternatives envisagées

| Alternative | Avantages | Raisons du rejet |
| --- | --- | --- |
| VPS unique auto-hébergé (Nginx + Gunicorn + PostgreSQL) | Contrôle total, coût prévisible | Administrer TLS, sauvegardes, mises à jour de sécurité et PostgreSQL demande du temps et des compétences d'exploitation hors périmètre pédagogique. |
| Backend Render servant aussi le frontend | Un seul déploiement, pas de CORS | Couplage des cycles de vie, cold start subi par les fichiers statiques, moins bonne mise en cache CDN. |
| SQLite en production | Aucune configuration | Persistance non fiable sur disque éphémère, concurrence limitée et migrations PostgreSQL spécifiques (contrainte d'exclusion) impossibles. |
| Sessions Django en cookies plutôt que JWT | Cookies `HttpOnly` plus résistants au vol par XSS | Moins adapté à une SPA et à une API stateless découplée ; le JWT a été retenu avec des durées courtes, en assumant le stockage dans `localStorage`. |
| Hébergement tout-en-un (type PaaS propriétaire avec auth intégrée) | Intégration rapide | Verrouillage plus fort et perte de maîtrise du modèle de rôles et des règles métier spécifiques. |

### Conséquences

**Positives**

- Mise en ligne rapide et gratuite, sans serveur à administrer.
- Déploiement continu : un push sur `main` met à jour le frontend et l'API.
- API stateless et base PostgreSQL managée ; les migrations sont rejouées à
  chaque build.
- Séparation claire des responsabilités : le frontend ne contient aucun secret
  et toutes les décisions d'autorisation restent côté serveur.

**Négatives et risques acceptés**

- **Cold start Render** : sur l'offre gratuite, la première requête peut
  attendre plusieurs dizaines de secondes. Le frontend atténue ce phénomène
  (bandeau dès 6 s, timeout à 15 s, session conservée) ; un passage à une offre
  payante ou un keep-alive pourra être décidé avant une démonstration critique.
- **Jetons dans `localStorage`** : en cas de XSS, un jeton pourrait être lu.
  Les jetons ont une durée de vie courte, React échappe les contenus et aucune
  donnée sensible n'est injectée en HTML brut ; une migration vers des cookies
  `HttpOnly` avec rotation et liste noire des refresh tokens est une évolution
  possible.
- **Limites des offres gratuites** : quotas de build, de bande passante et de
  base Neon ; à surveiller avant la soutenance.
- **Comptes de démonstration publics** : le mot de passe `Demo1234!` est
  volontairement documenté pour le jury ; il doit être changé ou les comptes
  supprimés avant tout usage réel.
- **Dépendance aux fournisseurs** : Vercel, Render et Neon constituent un
  verrouillage modéré ; l'usage de PostgreSQL, Django et JWT standards limite
  le coût d'un éventuel changement d'hébergeur.
- **Configuration CORS** : toute nouvelle URL frontend doit être ajoutée à
  `CORS_ALLOWED_ORIGINS` puis redéployée, sinon le navigateur bloque les
  appels API.

### Mise en œuvre et vérification

| Élément | Fichier / endpoint |
| --- | --- |
| Blueprint Render (build, start, health check, variables) | `render.yaml` |
| Réglages de sécurité, CORS, JWT, Argon2, WhiteNoise | `backend/config/settings.py` |
| Permissions RBAC et propriété | `backend/accounts/permissions.py`, `backend/salles/permissions.py` |
| Client HTTP, refresh JWT, gestion cold start | `frontend/src/api/client.js`, `frontend/src/context/AuthProvider.jsx` |
| Seed idempotent de démonstration | `backend/salles/management/commands/seed.py` |
| Guide de déploiement et checklist | `docs/DEPLOYMENT.md` |
| Santé de l'API | `GET /api/health/` |
| Documentation OpenAPI | `GET /docs/`, `GET /api/schema/`, `GET /redoc/` |
| Rewrite SPA | `frontend/vercel.json` |

Vérifications effectuées en production : API et frontend en ligne, Swagger et
schéma OpenAPI accessibles, connexion étudiante et réservations fonctionnelles,
en-tête CORS conforme à l'origine Vercel.
