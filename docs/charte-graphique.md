# Charte graphique — DZ-Cowork

Référentiel visuel de l'application. Il s'applique à tout le frontend
(`frontend/src`) et doit rester cohérent d'une page à l'autre.

## 1. Direction artistique

Une interface **moderne, lumineuse et aérée** façon SaaS contemporain :

- fond neutre très clair avec une subtile teinte indigo ;
- cartes blanches à coins généreux (`rounded-2xl`) et ombres douces ;
- dégradé indigo → violet réservé aux actions principales et au logo ;
- typographie sans-serif géométrique pour les titres, neutre pour le texte ;
- micro-interactions discrètes (survol qui soulève la carte, anneaux de focus).

## 2. Palette

| Rôle            | Jeton Tailwind        | Hex       | Usage                                   |
| --------------- | --------------------- | --------- | --------------------------------------- |
| Primaire        | `brand-600`           | `#4F46E5` | boutons, liens actifs, focus            |
| Primaire foncé  | `brand-700`           | `#4338CA` | survol des actions principales          |
| Accent          | `violet-500`          | `#8B5CF6` | fin du dégradé, badges, icônes          |
| Accent chaud    | `amber-500`           | `#F59E0B` | mise en garde, bandeau API lente        |
| Succès          | `emerald-500`         | `#10B981` | confirmations, statut « en ligne »      |
| Danger          | `red-500`             | `#EF4444` | erreurs 400/401/403/404/409             |
| Texte principal | `slate-900`           | `#0F172A` | titres, libellés                        |
| Texte secondaire| `slate-600`           | `#475569` | paragraphes, descriptions               |
| Texte atténué   | `slate-400`           | `#94A3B8` | mentions, placeholders                  |
| Surface         | `surface` (`#F6F7FB`) | —         | fond de page                            |
| Carte           | blanc                 | `#FFFFFF` | conteneurs, formulaires                 |
| Filet           | `slate-200/70`        | —         | bordures discrètes                      |

Dégradé de marque : `linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)`
(classe `.bg-brand-gradient`).

## 3. Typographie

| Usage            | Police             | Classe Tailwind | Graisse |
| ---------------- | ------------------ | --------------- | ------- |
| Titres, logo     | Plus Jakarta Sans  | `font-display`  | 700/800 |
| Texte courant    | Inter              | `font-sans`     | 400/500/600 |

- Chargées via Google Fonts dans `index.html` (repli `system-ui` hors ligne).
- Hiérarchie : `text-3xl/2xl` (titre de page), `text-xl` (titre de carte),
  `text-sm` (descriptions), `text-xs` (métadonnées).
- Interlettrage resserré sur les grands titres : `tracking-tight`.

## 4. Espacement, rayons et ombres

- Rayons : `rounded-xl` (champs, boutons), `rounded-2xl` (cartes, panneaux),
  `rounded-full` (badges, pastilles).
- Rythme d'espacement : multiples de 4 (`p-4`, `p-6`, `gap-4`, `gap-6`).
- Ombres : `shadow-card` au repos, `shadow-card-hover` au survol — jamais
  d'ombre noire opaque.
- Conteneur principal : `max-w-5xl`, padding horizontal `px-4`.

## 5. Composants de référence

Définis dans `frontend/src/index.css` (`@layer components`) :

| Classe          | Rôle                                                 |
| --------------- | ---------------------------------------------------- |
| `.btn-primary`  | dégradé de marque, ombre, survol qui soulève         |
| `.btn-secondary`| fond blanc, filet, texte slate                      |
| `.btn-danger`   | rouge discret (déconnexion, actions destructives)   |
| `.card`         | panneau blanc `rounded-2xl`, filet, `shadow-card`    |
| `.input`        | champ `rounded-xl`, anneau de focus `brand-500/15`  |
| `.label`        | libellé de champ (`text-sm font-medium slate-700`)  |
| `.badge-*`      | pastilles de rôle/statut (`rounded-full`)           |
| `.alert-*`      | bandeaux d'erreur, de succès et d'avertissement     |

Règle : **pas de couleur codée en dur dans les pages** — toujours passer par
un jeton (`brand-*`, `slate-*`, `emerald-*`, `red-*`, `amber-*`) ou une
classe composée ci-dessus.

## 6. États et accessibilité

- Focus visible : `focus-visible:ring-4 ring-brand-500/20`.
- Chargement : toujours le `Spinner` réutilisable + libellé explicite.
- Erreurs : message en français dans une `.alert-error` (`role="alert"`),
  succès dans une `.alert-success` (`role="status"`).
- Contraste minimum AA (texte `slate-900`/`slate-600` sur blanc).
- Cibles tactiles ≥ 40 px de haut (`py-2.5` minimum sur les boutons).

## 7. Animations

- Transitions courtes : `transition duration-200 ease-out`.
- Survol des cartes : `hover:-translate-y-0.5 hover:shadow-card-hover`.
- Aucune animation bloquante ; le spinner tourne en continu (`animate-spin`).
