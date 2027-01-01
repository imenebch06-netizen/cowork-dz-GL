# Rapport de sprint 2 — DZ-Cowork

> **Ticket :** DOC-08 (#30) · **Scrum Master :** Membre A — Sawsen (AOUZELLAG) · **Product Owner :** Membre B — Mounia (CHELOUAH)  
> **Période / jalon :** Sprint 2 (dates à confirmer depuis le Kanban GitHub) ; cohérent avec la clôture du Sprint 1 (`docs/SPRINT_1.md`) et le gel de code / préparation soutenance.  
> **Références Kanban :** #30 (DOC-08 / SPRINT_2), #31 (ADR), #32 (UML), #35 (DOC-13 slides).

## 1. Objectifs du Sprint 2

- Finaliser les règles métier avancées : quota de réservations actives, tarification dynamique, évolution des statuts, gestion des jours fériés (blocage, contrat `est_ferie` / US-16) et cohérence week-end/férié.
- Livrer la consultation des réservations côté gestionnaire (US-17) et renforcer la robustesse UX/erreurs.
- Fournir un `seed.py` de démonstration et stabiliser les scénarios de test.
- Clôturer la documentation finale : ADR, UML alignés sur le code réel, OpenAPI `/docs` validable, `SPRINT_2.md`.
- Préparer la soutenance (DOC-13 : slides, démo, répétition audit oral).

## 2. Tâches accomplies par chaque membre

*Synthèse basée sur les preuves Git/code locales (`git log`, diffs, fichiers présents) ; les approbations PR distantes, CI distante et déploiements live ne sont pas vérifiables localement.*

### Membre A — Salles, Disponibilités, Jours fériés & Scrum Master S2 (Sawsen)

- **US-16 livrée et mergée** (PR #62, merge `e60a761` ; commits `fff5ebc`, `408b7c9`) :
  - `backend/salles/data/jours_feries_dz.json` : calendrier 2026–2027 (14 jours/an), fêtes religieuses marquées `est_approximatif: true`.
  - `backend/salles/jours_feries.py` : contrat `est_ferie` / `obtenir_jour_ferie` sans lecture DB, cache Django 24 h, appel Nager.Date (timeout 3 s, `urllib`) puis repli local JSON + `logger.warning`.
  - Modèle `JourFerie` + migration `backend/salles/migrations/0003_jourferie.py` + commande `import_jours_feries`.
  - Endpoint `GET /api/salles/jours-feries/` et hook dans `backend/salles/disponibilite.py` (exclusion des salles `fermee_jours_feries=True` quand jour férié, sans requête SQL supplémentaire).
  - Frontend : bandeau jour férié sur `/salles/disponibilite` (mention estimative si applicable, échec récupération calendrier non bloquant). Tests backend associés.
- **Documentation Jour 13 mergée dans `main`** (PR #68 / merge `549bbb5`, commit doc `98540f1`) :
  - `docs/DOC-01-cas-utilisation.md` : alignement acteurs/UC avec endpoints/pages réels (US-06/07/08/16/17), remplacement des mentions génériques par équivalents DRF/JWT/permissions.
  - `docs/DOC-02-classes.md` : réalignement sur l'ORM réel (`ImageSalle`, `A_VENIR`, `ADMIN`, Argon2, contraintes/index, champs réels).
  - `docs/ADR.md` : ADR-002 (intégration externe & performance / N+1) complété.
  - `docs/contrat-est-ferie.md` : mise à jour du statut d'intégration US-16 (hook disponibilité branché).
- **En cours (ce ticket)** : `docs/SPRINT_2.md` (#30). Reste à mener : revue croisée US-17, préparation slides DOC-13 (#35).

### Membre B — Réservations & cœur métier (Mounia)

- **Commits/PR réels (sprint 2, `git log`)** : `dcc2dfe` / PR #55 (US-11 modèle réservation), `9328bbe` / PR #57 (US-10 côté lot salles/CRUD intégré), `3cb4246` / PR #58 (US-14 parcours réservation), `4b1a23b` / PR #60 (US-15 mes réservations/annulation), `20825c5` / PR #61 + `d8f6328` (DOC-05 activité), `5131691`/`5dfee1d` (alignement DOC-05), puis **PR #67 / merge `6d8de54`** (`f203ac8` + `5dfee1d`) : `fix(reservations): unifier les jours feries et activer les majorations`.
- **Correctif vérifié dans `6d8de54` (diff réel)** :
  - Suppression de la double source : `backend/reservations/jours_feries.py` et `backend/reservations/jours_feries_dz.json` supprimés.
  - `backend/reservations/services.py` importe désormais `from salles.jours_feries import est_ferie` (source unique) ; `_verifier_jour_ferie()` bloque les salles `fermee_jours_feries=True` sur jour férié ; `_calculer_tarif()` utilise `est_ferie(debut)` + week-end algérien **vendredi-samedi** (`weekday()` 4/5), applique **un seul multiplicateur** (férié prioritaire, pas de cumul) via `pricing`.
  - `backend/reservations/pricing.py` : expose `WEEKEND_MULTIPLIER` (+20 %) et `HOLIDAY_MULTIPLIER` (+30 %) ; la fonction pure applique le multiplicateur fourni et signale `weekend_or_holiday_applied`.
  - `backend/reservations/tests.py` : ajout/mise à jour de tests couvrant le blocage création sur fête religieuse estimée (`2027-03-10`, Aïd el-Fitr, calendrier `salles`), `tarif_ferie_applique` selon calendrier `salles` (cas férié estimé ouvert + jour ouvré), et règle week-end algérien vendredi/samedi (dimanche non majoré).
  - `docs/uml/activite.md` aligné sur la règle « +30 % férié, +20 % week-end algérien (vendredi-samedi), un seul taux ».
- **Point restant à confirmer côté métier/UI** : le libellé/semantique de `tarif_ferie_applique` couvre les cas week-end/ferié majorés (nom historique) ; à valider avec la présentation produit.

### Membre C — Comptes, Sécurité, Plateforme (Imene)

- **Commits/PR réels (`git log`)** : auth/comptes/admin (`f0b0595`, `5490a3c`, `03fd84f`, PRs comptes/admin associées), `a895839` (`feat(seed): commande de seed complète...`, US-18), déploiement/CI/docs (`932a939`, `3577bf0`, `68301ad`, `5b74263`, `68488b1`, `a723c56`, `0e8aec4`, `f78ed13`, PRs #63/#64 côté doc/déploiement), robustesse frontend `c34b1d3` (US-19), **US-17 livrée** via `f58c454` / PR #64 (`641b255`, merge `b126eab`).
- **Suivi post-merge production (non vérifiable localement)** : appliquer la migration `0003_jourferie.py` et exécuter `import_jours_feries --annee 2027` sur Neon ; configurer un cache partagé (`CACHES`) si Gunicorn multi-workers ; vérifier CI distante GitHub Actions et déploiements Vercel/Render/Neon en conditions réelles.

## 3. Obstacles rencontrés

- **Double source de vérité jours fériés (`salles` vs `reservations`)** : détectée en audit croisé ; résolue sur `main` par PR #67 / `6d8de54` (suppression du module JSON local `reservations`, branchement sur `salles.jours_feries`).
- **Dates religieuses 2026–2027 estimatives** : marquées `est_approximatif: true` dans `backend/salles/data/jours_feries_dz.json` ; à confirmer par décret officiel du Ministère des Affaires religieuses et des Wakfs avant présentation comme dates définitives.
- **`LocMemCache` par processus** : acceptable en local/dev, mais insuffisant pour partager le cache des jours fériés entre workers Gunicorn en production tant que `CACHES` n'est pas configuré.
- **US-17 (état actuel vérifié sur `main`)** : identité client exposée côté API/ UI limitée à `etudiant_email` (pas nom/prénom/UUID étudiant) ; accès gestionnaire via `/gestion` puis carte/lien vers `/gestion/reservations` (pas de lien direct « Réservations » dans la nav globale ni dans `GestionSallesPage.jsx`) ; libellé résiduel `(US-16)` dans `frontend/src/pages/gestion/EspaceGestionPage.jsx` pour la carte Réservations.
- **Écarts documentaires/techniques mineurs à suivre** : `docs/charte-graphique.md` ne correspond pas totalement aux tokens réels (`frontend/src/styles/tokens.css` / `index.css`) ; `backend/salles/management/commands/seed.py` utilise encore `debut.weekday() >= 5` pour la démo (samedi-dimanche) et ne s'appuie pas sur `est_ferie` pour les jours fériés ; écart de numérotation possible entre Kanban GitHub (#31 ADR, #32 UML) et plan initial.
- **Bonus US-20 (Playwright, #22)** : non démarré.

## 4. Changement de cap et leçons apprises

- **Rééquilibrage de charge** : US-17 a été implémentée par Membre C (`f58c454` / PR #64) puis reprise en revue croisée/audit par Membre A pour vérifier RBAC, périmètre de données et points UX/API restants.
- **Contrat d'interface inter-modules** : ne pas se limiter au document `docs/contrat-est-ferie.md` ; ouvrir le contrat avec un test d'intégration inter-modules couvrant aussi une fête religieuse mobile/estimative (cas `2027-03-10`). C'est ce type de test qui a permis de sécuriser la correction de la double source avant le gel.
- **Documentation continue** : mettre à jour UML/ADR dans la même dynamique que les PR fonctionnelles (ex. DOC-05/ADR-002/contrat) plutôt qu'en fin de sprint, pour éviter les écarts code-doc.
- **Traçabilité Agile** : conserver une convention d'identifiants unique entre Kanban GitHub, titres de PR et documents de sprint (`SPRINT_2.md`, ADR, UML) pour faciliter l'audit.

## 5. Éléments de preuve (locaux)

- Git : merges PR #62, #63, #64, #67, #68 visibles sur `main` (`git log`).
- Vérifications précédentes (session locale, SQLite `DATABASE_URL=""` forcé en process Python) : `pytest salles/` PASS (121), sous-ensemble `reservations -k "ferie or holiday"` PASS (1), `makemigrations --check --dry-run` PASS, `black`/`ruff` PASS, `spectacular --validate --fail-on-warn` PASS, `npm run lint/format:check/build` PASS.
- Non vérifiables localement : approbations PR GitHub, exécution CI distante, déploiements Vercel/Render/Neon, migration/import Neon, confirmation décret officiel dates religieuses.