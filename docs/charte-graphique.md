# Charte graphique — DZ-Cowork (thème « StayScape »)

Référentiel visuel de l'application. Il s'applique à tout le frontend
(`frontend/src`) et doit rester cohérent d'une page à l'autre.

**Source de vérité technique** : `frontend/src/styles/tokens.css` (variables
CSS) exposées à Tailwind v4 dans `frontend/src/index.css` via `@theme inline`.

## 1. Direction artistique

Un thème **éditorial, lumineux et sobre** (inspiré du modèle StayScape) :

- fond crème, bordures fines (1 px), aucune ombre marquée au repos ;
- cartes spacieuses, blanc pur, coins `rounded-card` ;
- **CTA noir encre** (pilules), accents **sable** discrets ;
- typographie géométrique, titres serrés (`tracking-tight`) ;
- animations limitées à des transitions courtes (survol qui soulève).

## 2. Palette

| Rôle               | Jeton (`tokens.css`)    | Hex       | Usage                                |
| ------------------ | ----------------------- | --------- | ------------------------------------ |
| Fond de page       | `--dz-canvas`           | `#F6F3ED` | corps de page crème                  |
| Fond doux          | `--dz-canvas-soft`      | `#FBF9F5` | en-têtes, pieds de page, panneaux    |
| Surface            | `--dz-surface`          | `#FFFFFF` | cartes, formulaires                  |
| Encre (CTA)        | `--dz-ink`              | `#15130F` | boutons primaires, titres            |
| Encre survol       | `--dz-ink-soft`         | `#2E2A24` | survol du CTA                        |
| Texte              | `--dz-text`             | `#1C1917` | texte courant                        |
| Texte secondaire   | `--dz-text-muted`       | `#6F675E` | descriptions                         |
| Texte atténué      | `--dz-text-subtle`      | `#A29888` | mentions, placeholders, icônes       |
| Filet              | `--dz-line`             | `#E7E1D6` | bordures fines                       |
| Filet fort         | `--dz-line-strong`      | `#D6CEC0` | survol de bordure                    |
| Sable              | `--dz-sand`             | `#C3A878` | accents, décores                     |
| Sable doux         | `--dz-sand-soft`        | `#EFE6D5` | fonds d'accent, surbrillance titre   |
| Sable profond      | `--dz-sand-deep`        | `#A5885C` | texte sur fond sable                 |
| Succès             | `--dz-success` / `_soft`| `#3F7A55` / `#E9F1EA` | statut confirmée          |
| Avertissement      | `--dz-warning` / `_soft`| `#97702A` / `#F7EFDD` | statut en attente        |
| Danger             | `--dz-danger` / `_soft` | `#A4453C` / `#F8EAE8` | annulée, erreurs         |
| Info               | `--dz-info` / `_soft`   | `#4A6B86` / `#E9EFF4` | messages neutres         |

Utilitaires Tailwind générés : `bg-canvas`, `bg-surface`, `text-ink`,
`text-muted`, `border-line`, `bg-sand-soft`, `text-success`, `bg-danger-soft`…

## 3. Typographie

| Usage            | Police            | Classe         | Graisse           |
| ---------------- | ----------------- | -------------- | ----------------- |
| Titres, logo     | Plus Jakarta Sans | `font-display` | 600 / 700 / 800   |
| Texte courant    | Inter             | `font-sans`    | 400 / 500 / 600   |

Chargées via Google Fonts dans `index.html` (repli `system-ui` hors ligne).

- Hiérarchie : `text-3xl` (titre de page), `text-xl` (titre de panneau),
  `text-sm` (descriptions), `text-xs` (métadonnées, eyebrows en capitales
  avec `tracking-[0.18em]`).
- `h1…h4` héritent de `font-display` et `letter-spacing: -0.03em`.

## 4. Espacement, rayons et ombres

| Jeton            | Valeur     | Usage                          |
| ---------------- | ---------- | ------------------------------ |
| `--dz-radius-card`  | `0.875rem` | cartes                       |
| `--dz-radius-panel` | `1.25rem`  | panneaux, écrans d'auth       |
| `--dz-radius-control`| `0.625rem`| champs, alertes               |
| `--dz-radius-pill`   | `999px`    | boutons, badges               |
| `--dz-shadow-card`   | très douce | cartes au repos               |
| `--dz-shadow-raised` | modérée   | survol, éléments flottants    |
| `--dz-shadow-float`  | large     | toasts                        |
| `--dz-container`     | `68rem`    | largeur maximale du contenu   |

Rythme d'espacement : multiples de 4 (`p-5`, `p-6`, `gap-4`, `gap-5`).

## 5. Composants partagés (`frontend/src/components/ui/`)

| Composant              | Rôle                                                 |
| ---------------------- | ---------------------------------------------------- |
| `AppShell`             | navbar sobre + lien actif + badge rôle + déconnexion |
| `PageHeader`           | eyebrow, titre, description, actions, fil d'Ariane   |
| `Card` / `CardHeader`  | panneau blanc à filet fin, `interactive` = survol    |
| `Button` / `ButtonLink`| variantes `primary` (noir), `secondary`, `sand`, `ghost`, `danger` |
| `Input`                | champ + label + icône + erreur + indice              |
| `Badge` / `StatusBadge`| pastilles ; statuts de réservation (EN_ATTENTE…)     |
| `Alert` / `ToastProvider` | bandeaux d'état + toasts éphémères (`useToast`)   |
| `ErrorBanner`          | erreur Axios → titre + message + variante (403/409…) |
| `Spinner`              | indicateur de chargement sobre                       |
| `ColdStartBanner`      | bandeau `/api/health/` pendant le réveil de l'API    |
| `ErrorBoundary`        | écran de repli en cas d'erreur de rendu              |
| `AuthSplitLayout`      | mise en page split des écrans d'authentification     |
| `RoomCard`             | carte de salle (pages US-07/08/10 — membre A)        |
| `BookingSummaryCard`   | résumé de réservation (pages US-14/15/16 — membre B) |

Règle : **pas de couleur codée en dur dans les pages** — toujours un jeton
(`ink`, `sand`, `muted`, `line`, `success`…) ou une classe utilitaire issue
des tokens.

## 6. États, accessibilité et erreurs

- Focus : `focus-visible:ring-2 ring-ink/25` sur les contrôles.
- Chargement : `Spinner` + libellé explicite ; boutons `disabled` pendant
  la soumission.
- Erreurs HTTP (client unique `src/api/client.js`) :
  - **401** → purge de la session, `ProtectedRoute` redirige vers `/login` ;
  - **403** → écran 403 (`RoleRoute`) ou `ErrorBanner` titre « Accès refusé » ;
  - **400 / 409** → message métier renvoyé par l'API (champs ou `detail`) ;
  - **timeout / 503 / réseau** → `ColdStartBanner` (réveil de Render).
- Contraste AA : `text-ink` / `text-muted` sur crème ou blanc.
- Cibles tactiles ≥ 36 px de haut (boutons `h-9` / `h-11`).

## 7. Animations

- `transition duration-200 ease-out` par défaut.
- Cartes : `hover:-translate-y-0.5 hover:shadow-raised`.
- Aucune animation bloquante ; `animate-spin` réservé au `Spinner`.
