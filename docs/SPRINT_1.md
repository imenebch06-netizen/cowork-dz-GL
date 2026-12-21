# Rapport de sprint 1 — DZ-Cowork

> **Ticket :** DOC-07 (#29) · **Auteur :** membre C · **Rédigé pendant :** sprint 2
> **Dates du sprint :** à compléter depuis le tableau Kanban

## 1. Résumé

Le sprint 1 a posé les fondations du projet : dépôt outillé (linters, CI),
backend Django/JWT fonctionnel, frontend React avec authentification et
esign system, et les premiers diagrammes UML. Le produit n'est pas encore
utilisable de bout en bout (salles et réservations non modélisées), mais
l'ossature technique est en place et les membres peuvent travailler en
parallèle sans se marcher dessus.

## 2. Objectifs et résultat

| Objectif du sprint | Résultat |
| --- | --- |
| Structure du dépôt, linters, CI | ✅ T-01, T-02 — PR #36, #37 |
| Authentification JWT + rôles | ✅ US-01, US-02, US-03 — PR #40 |
| Endpoint `/health` et cold start | ✅ US-04 — PR #42 (bandeau côté front) |
| Socle React (routing, auth, erreurs) | ✅ PR #42 |
| Charte graphique du produit | ✅ thème StayScape + `docs/charte-graphique.md` |
| Diagrammes UML (DOC-01 → DOC-06) | ⚠️ DOC-03, DOC-04, DOC-06 ✅ · DOC-01, DOC-02 en attente de revue · DOC-05 à faire |
| Modèle Salle / Réservation | ❌ non démarré (membres A et B) |
| Déploiement production (US-05) | ❌ non démarré |

## 3. Livré (mergé sur `main`, CI verte)

| PR | Contenu | Tickets |
| --- | --- | --- |
| #36 | Structure backend DRF + frontend Vite + linters | T-01 |
| #37 | Workflow GitHub Actions + badges README | T-02 |
| #40 | Modèle `User`, JWT, permissions RBAC | US-01, US-03 |
| #42 | Socle React : client HTTP, auth, routing protégé, 403, cold start, design system StayScape, espace gestionnaire | US-02, US-04 |
| #41 | Diagramme de déploiement (DOC-06) | DOC-06 |
| #43 | Lien vers le tableau Kanban dans le README | — |

**Tickets fermés :** #1, #2, #3, #4, #5, #6, #25, #26, #28 (9 au total).

## 4. Non livré / en attente

- **PR ouvertes approuvées, à merger :** #44 (DOC-04), #45 (DOC-03), #46 (US-12 tarif).
- **PR bloquées faute de relecture :** #38 (DOC-01), #39 (DOC-02).
- **DOC-05** (diagramme d'activité), **DOC-07** (ce rapport), **DOC-08** (rapport S2).
- **Backend métier :** `salles` et `reservations` n'ont **aucune migration** — la base Neon ne contient que `accounts`.
- **Frontend métier :** catalogue (US-07/US-08), parcours de réservation (US-14/US-15), images de la charte.
- **Tests :** aucun test unitaire ni E2E pour l'instant (US-17, US-20).

## 5. Métriques

| Indicateur | Valeur |
| --- | --- |
| PR mergées | 6 (#36, #37, #40, #41, #42, #43) |
| Tickets fermés | 9 |
| Exécutions CI sur `main` | 100 % vertes (≈ 30 s par run) |
| Composants UI partagés | 20 (`frontend/src/components/ui/`) |
| Pages | 8 (accueil, login, register, 403, 404, 3 espaces gestion) |
| Secret commité | 0 (`.env` ignoré et vérifié avec `git check-ignore`) |
| Revues croisées obtenues | 6 approvals (Mounia, Sawsen) |

## 6. Changement de cap

1. **Charte graphique :** une première charte (dégradé indigo/violet, fond
   teinté) a été **remplacée** par un thème éditorial clair « StayScape »
   (crème, encre noire, accents sable). Refonte complète des tokens
   (`src/styles/tokens.css`) et des composants — décision prise en milieu de
   sprint pour un rendu plus sobre et plus proche du rendu final attendu.
2. **Stratégie frontend :** plutôt que de coder les pages une par une, on a
   construit d'abord un **socle** (client HTTP unique, composants
   partagés, routing protégé). Les US-07 et US-14 pourront s'y greffer sans
   réécriture.
3. **Base de données :** passage de la SQLite locale à **Neon** via un
   `.env` non versionné. L'initialisation a révélé que les applications
   `salles` et `reservations` n'ont aucune migration — le modèle de données
   reste à écrire.
4. **Revue en équipe :** le rythme des merges a été freiné par les attentes
   de revue (#38, #39 toujours sans approbation) → adoption d'une règle de
   **2 approvals minimum** et de demandes de revue systématiques.

## 7. Leçons apprises

- **Centraliser tôt** (client HTTP, tokens de style, composants) évite que
  trois membres produisent trois interfaces incohérentes.
- **Anticiper le cold start de Render** côté front : bandeau + sondage
  continu de `/api/health/`, plutôt que des erreurs muettes.
- **Les revues croisées sont le vrai goulot** d'évaporation : une PR sans
  demande de revue explicite reste bloquée des jours.
- **Ne jamais committer un secret** : `.env` ignoré, `.env.example` tenu à
  jour, vérification systématique avant push.
- **Prévoir des replis visuels** (composant `Photo` à motif sable) tant que
  les images ne sont pas fournies : pas d'image cassée, pas de blocage.
- **Santé de la machine** : un disque plein a bloqué `lint`/`build`
  (cache npm à vider) — à vérifier avant une session de vérification.

## 8. Sprint 2 (prévision)

1. Merger #44, #45, #46 et obtenir les revues de #38, #39.
2. Créer les modèles et migrations `salles` / `reservations` (A et B).
3. Catalogue public US-07/US-08 et parcours de réservation US-14/US-15.
4. Script de seed US-18 (comptes et salles de démonstration pour le jury).
5. Rapport SPRINT_2 (DOC-08, membre A) et mise à jour du Kanban.
