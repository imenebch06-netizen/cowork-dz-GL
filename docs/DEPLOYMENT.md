# Guide de déploiement — DZ-Cowork

Ce document décrit le déploiement de DZ-Cowork en production :

- **Frontend** : Vercel (React 19 + Vite, fichiers statiques)
- **Backend** : Render (Django 6 + DRF + Gunicorn)
- **Base de données** : Neon (PostgreSQL)

Le schéma de topologie et le détail des flux sont disponibles dans
[`docs/uml/deploiement.md`](uml/deploiement.md).

## 1. Prérequis

- Un compte GitHub avec accès au dépôt `cowork-dz-GL`.
- Un compte Render et un compte Vercel.
- Un projet Neon (PostgreSQL) avec sa chaîne de connexion.
- Les outils `git`, `python` et `npm` pour les vérifications locales.

> **Règle de sécurité** : ne jamais committer `.env`, une chaîne de connexion
> Neon, la `SECRET_KEY` ou un jeton JWT. Les secrets sont saisis uniquement dans
> les tableaux de bord Render, Vercel et Neon.

## 2. Base de données Neon

1. Créer un projet PostgreSQL dans Neon.
2. Récupérer la chaîne de connexion fournie par Neon, de la forme :

   ```text
   postgresql://<utilisateur>:<mot_de_passe>@<hote>/<base>?sslmode=require
   ```

3. Conserver cette chaîne pour la variable `DATABASE_URL` du service Render.
   Le schéma doit être `postgres://` ou `postgresql://` ; sinon le backend
   refuse de démarrer.
4. Les migrations sont appliquées automatiquement à chaque déploiement Render
   par la commande de build (`python manage.py migrate`).

### Initialiser les données de démonstration

La commande `seed` (application `salles`) est idempotente : elle crée ou met à
jour les comptes, équipements, salles et réservations de démonstration avec des
identifiants déterministes. Elle recalcule les dates par rapport au jour
courant.

Lorsque le Shell Render n'est pas disponible (offre gratuite), exécuter la
commande depuis un poste local en pointant temporairement vers Neon :

```powershell
# PowerShell — remplacer <CHAINE_NEON> par la valeur réelle, sans la committer
$env:DATABASE_URL = '<CHAINE_NEON>'
cd backend
python manage.py seed
Remove-Item Env:DATABASE_URL
```

Sous macOS/Linux :

```bash
DATABASE_URL='<CHAINE_NEON>' python backend/manage.py seed
```

Comptes de démonstration créés (mot de passe commun : `Demo1234!`) :

| Rôle         | E-mail                    |
| ------------ | ------------------------- |
| Administrateur | `admin@dzcowork.dz`     |
| Gestionnaire | `gestionnaire@dzcowork.dz` |
| Étudiant     | `etudiant@univ-bejaia.dz` |
| Client       | `client@example.com`      |

> Ces comptes et ce mot de passe sont publics et destinés à la démonstration.
> Ils ne doivent pas être utilisés pour des données réelles. Si une ancienne
> chaîne Neon a été exposée dans l'historique Git, réinitialiser son mot de passe
> dans Neon avant toute mise en production.

## 3. Backend sur Render

Le service est décrit dans `render.yaml` à la racine du dépôt. La méthode
recommandée est le déploiement par **Blueprint** :

1. Dans Render, choisir **New → Blueprint** et sélectionner le dépôt GitHub.
2. Render lit `render.yaml` et propose le service `dz-cowork-api-imenebch06`.
3. Renseigner les variables demandées manuellement (`sync: false`), notamment
   `DATABASE_URL` avec la chaîne Neon.
4. Déployer. Chaque push sur `main` redéploie automatiquement le service.

### Configuration du service

| Paramètre | Valeur |
| --- | --- |
| Type | Web Service (Python) |
| Plan | Free |
| Root directory | `backend` |
| Build command | `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate` |
| Start command | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT` |
| Health check path | `/api/health/` |
| Version Python | `3.12.7` (variable `PYTHON_VERSION`) |

### Variables d'environnement backend

| Variable | Obligatoire | Valeur / rôle |
| --- | --- | --- |
| `SECRET_KEY` | Oui | Générée par Render (`generateValue: true`) ; ne pas réutiliser en local. |
| `DEBUG` | Oui | `False` en production. |
| `DATABASE_URL` | Oui en production | Chaîne de connexion Neon (`postgresql://...`). À saisir dans Render, jamais dans le dépôt. Sans cette variable, Django retombe sur SQLite (usage local uniquement). |
| `CORS_ALLOWED_ORIGINS` | Oui | Origines autorisées, séparées par des virgules. Valeur actuelle : `https://dz-cowork-frontend.vercel.app,http://localhost:5173,http://localhost:5174`. |
| `ALLOWED_HOSTS` | Non | Render ajoute automatiquement `RENDER_EXTERNAL_HOSTNAME`. À compléter uniquement en cas de domaine personnalisé. |
| `CSRF_TRUSTED_ORIGINS` | Non | Render ajoute automatiquement `https://<RENDER_EXTERNAL_HOSTNAME>`. À compléter pour un domaine personnalisé. |
| `SIMPLE_JWT_ACCESS_TOKEN_LIFETIME` | Non | Durée du jeton d'accès (défaut : `5m`). |
| `SIMPLE_JWT_REFRESH_TOKEN_LIFETIME` | Non | Durée du jeton de rafraîchissement (défaut : `1d`). |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Non | Requises pour l'upload des photos de salles et des registres de commerce (aucun fichier n'est stocké sur le disque éphémère de Render) ; sans elles, ces endpoints renvoient `503`. |

Lorsque `DEBUG=False`, le backend active `SECURE_PROXY_SSL_HEADER`, les cookies
sécurisés et WhiteNoise pour les fichiers statiques. `gunicorn` et `whitenoise`
sont déjà présents dans `backend/requirements.txt`.

### Modifier les variables

- **Via Blueprint (recommandé pour les valeurs non secrètes)** : modifier
  `render.yaml`, committer, pousser sur `main`, puis synchroniser le Blueprint
  dans Render.
- **Via le tableau de bord Render** : pour les secrets (`DATABASE_URL`) ou une
  modification d'urgence. Un redéploiement manuel est nécessaire après
  changement d'une variable.

## 4. Frontend sur Vercel

1. Dans Vercel, importer le dépôt GitHub `cowork-dz-GL`.
2. Configurer le projet :
   - **Root Directory** : `frontend`
   - **Framework Preset** : Vite
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
3. Ajouter la variable d'environnement de production :

   | Variable | Valeur |
   | --- | --- |
   | `VITE_API_URL` | `https://dz-cowork-api-imenebch06.onrender.com` |

   Ne pas mettre de slash final. Cette valeur est intégrée au bundle au moment
   du build : après modification, relancer un déploiement Vercel.
4. Déployer. Chaque push sur `main` déclenche un redéploiement automatique.

### Routage SPA

`frontend/vercel.json` contient une réécriture de toutes les routes vers
`/index.html` :

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Elle est nécessaire pour que les routes React Router (`/login`, `/register`,
`/salle/...`, `/gestion`, etc.) fonctionnent lors d'un rafraîchissement ou d'un
accès direct.

## 5. CORS et communication frontend ↔ backend

Le navigateur appelle l'API Render depuis l'origine Vercel. Le backend doit
autoriser exactement cette origine dans `CORS_ALLOWED_ORIGINS` (sans slash
final). En cas de changement d'URL frontend :

1. Mettre à jour `CORS_ALLOWED_ORIGINS` dans `render.yaml` (et synchroniser le
   Blueprint) ou dans le tableau de bord Render.
2. Mettre à jour `VITE_API_URL` dans Vercel si l'URL de l'API change.
3. Redéployer les deux services si nécessaire.

## 6. Vérifications après déploiement

Remplacer les URL si le nom du service change.

```powershell
# Santé de l'API
Invoke-RestMethod https://dz-cowork-api-imenebch06.onrender.com/api/health/

# Documentation OpenAPI
Invoke-WebRequest https://dz-cowork-api-imenebch06.onrender.com/docs/ | Select-Object StatusCode
Invoke-WebRequest https://dz-cowork-api-imenebch06.onrender.com/api/schema/ | Select-Object StatusCode

# Page frontend
Invoke-WebRequest https://dz-cowork-frontend.vercel.app | Select-Object StatusCode
```

Vérifier aussi :

1. **Connexion de démonstration** : ouvrir l'application Vercel et se connecter
   avec `etudiant@univ-bejaia.dz` / `Demo1234!`, puis consulter les salles et
   les réservations.
2. **CORS** : la réponse de connexion doit contenir
   `access-control-allow-origin: https://dz-cowork-frontend.vercel.app`.
3. **Données** : `GET /api/salles/` et les réservations de l'étudiant
   retournent les données attendues.
4. **Routes profondes** : ouvrir directement une URL comme
   `https://dz-cowork-frontend.vercel.app/login` et la rafraîchir.

Exemple de vérification API en ligne de commande (sans exposer de secret) :

```powershell
$body = @{ email = 'etudiant@univ-bejaia.dz'; password = 'Demo1234!' } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post `
  -Uri https://dz-cowork-api-imenebch06.onrender.com/api/auth/login/ `
  -ContentType 'application/json' -Body $body `
  -Headers @{ Origin = 'https://dz-cowork-frontend.vercel.app' }
$login.user.role
```

## 7. Dépannage

| Symptôme | Piste |
| --- | --- |
| Première requête lente (jusqu'à ~50 s) | Le service Render gratuit s'endort après inactivité ; le frontend affiche un bandeau de démarrage à froid et conserve la session. |
| Erreur CORS dans le navigateur | Vérifier que `CORS_ALLOWED_ORIGINS` contient l'origine exacte du frontend, sans slash final, et que Render a bien redéployé. |
| `DisallowedHost` | Vérifier `RENDER_EXTERNAL_HOSTNAME` / `ALLOWED_HOSTS`, ou ajouter le domaine personnalisé. |
| `DATABASE_URL doit utiliser le schéma...` | La chaîne ne commence pas par `postgres://` ou `postgresql://` ; corriger la variable dans Render. |
| Erreur de migration au build | Vérifier que `DATABASE_URL` est accessible depuis Render et que la base Neon est active. |
| Page blanche ou 404 sur une route profonde | Vérifier la présence de `frontend/vercel.json` et le rewrite vers `/index.html`. |
| Erreur 503 sur l'upload de photos ou le dépôt d'un registre de commerce | Configurer les trois variables Cloudinary ; sans elles, les uploads sont désactivés proprement (`503`) et aucun fichier n'est écrit sur le disque Render. |
| Données de démo absentes | Relancer `python manage.py seed` avec `DATABASE_URL` pointant vers Neon. |

## 8. URLs de production

| Ressource | URL |
| --- | --- |
| Application | https://dz-cowork-frontend.vercel.app |
| API (santé) | https://dz-cowork-api-imenebch06.onrender.com/api/health/ |
| Swagger | https://dz-cowork-api-imenebch06.onrender.com/docs/ |
| Schéma OpenAPI | https://dz-cowork-api-imenebch06.onrender.com/api/schema/ |
| ReDoc | https://dz-cowork-api-imenebch06.onrender.com/redoc/ |
| Kanban | https://github.com/users/imenebch06-netizen/projects/1 |

## 9. CI/CD

Le workflow GitHub Actions `.github/workflows/ci.yml` s'exécute sur chaque
`push` et `pull_request` vers `main` :

- **Backend** : `black --check .`, `ruff check .`, `pytest`.
- **Frontend** : `npm ci`, `npm run lint`, `npm run format:check`,
  `npm run build`.

Render et Vercel redéploient automatiquement depuis `main`. Avant de pousser,
reproduire les vérifications localement (voir le `README.md`).
