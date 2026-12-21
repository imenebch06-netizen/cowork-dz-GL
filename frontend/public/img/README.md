# Images du frontend

Photos servies à la racine : `/img/…`. Elles sont **versionnées** (chargées
paresseusement, avec repli sable propre via le composant `Photo` si un
fichier venait à manquer).

## Fichiers présents

| Fichier             | Sujet (photo réelle)                                 | Utilisé dans                      |
| ------------------- | ---------------------------------------------------- | --------------------------------- |
| `hero-left.jpg`     | Étudiants autour d'une table, ordinateurs ouverts    | Hero, colonne gauche (qui flotte) |
| `hero-right.jpg`    | Salle de réunion vitrée, table en bois, sièges roses | Hero, colonne droite (qui flotte) |
| `services-bg.jpg`   | Grande salle de réunion avec vue sur la ville        | Carte phare « Catalogue »         |
| `problem-1.jpg`     | Espace partagé très fréquenté (tables occupées)      | Problème #1                       |
| `problem-2.jpg`     | Réunion en cours dans une salle déjà occupée         | Problème #2                       |
| `problem-3.jpg`     | Révisions sur un carnet posé sur une table encombrée | Problème #3                       |
| `space-etude.jpg`   | Poste calme près d'une fenêtre, plante verte         | Galerie « Salle d'étude »         |
| `space-reunion.jpg` | Grande salle de réunion, table longue, fenêtres      | Galerie « Salle de réunion »      |
| `space-atelier.jpg` | Groupe travaillant autour d'une grande table en bois | Galerie « Atelier collaboratif »  |
| `space-lounge.jpg`  | Coin détente, fauteuils clairs, lumière naturelle    | Galerie « Coin détente »          |
| `strip-1.jpg`       | Couloir vitré d'un espace de coworking               | Bande défilante (marquee)         |
| `strip-2.jpg`       | Amphithéâtre plein pour une conférence               | Bande défilante (marquee)         |
| `strip-3.jpg`       | Réunion d'équipe autour d'un ordinateur              | Bande défilante (marquee)         |
| `strip-4.jpg`       | Poste de travail, ordinateur portable                | Bande défilante (marquee)         |
| `strip-5.jpg`       | Mains gesticulant pendant une présentation           | Bande défilante (marquee)         |
| `strip-6.jpg`       | Grande conférence dans un amphithéâtre               | Bande défilante (marquee)         |

Formats acceptés : `.jpg`, `.jpeg`, `.png`, `.webp`.

## Provenance et licence

Toutes les photos proviennent d'**Unsplash** (licence Unsplash : usage libre,
y compris commercial, attribution appréciée mais non obligatoire).
Identifiants des photos d'origine (`https://images.unsplash.com/<id>`), utiles
pour retrouver la source ou la photo originale en plus grand :

| Fichier             | Identifiant Unsplash               |
| ------------------- | ---------------------------------- |
| `hero-left.jpg`     | `photo-1521737711867-e3b97375f902` |
| `hero-right.jpg`    | `photo-1497366811353-6870744d04b2` |
| `services-bg.jpg`   | `photo-1517502884422-41eaead166d4` |
| `problem-1.jpg`     | `photo-1568992687947-868a62a9f521` |
| `problem-2.jpg`     | `photo-1542744173-8e7e53415bb0`    |
| `problem-3.jpg`     | `photo-1434030216411-0b793f4b4173` |
| `space-etude.jpg`   | `photo-1497215728101-856f4ea42174` |
| `space-reunion.jpg` | `photo-1431540015161-0bf868a2d407` |
| `space-atelier.jpg` | `photo-1522071820081-009f0129c71c` |
| `space-lounge.jpg`  | `photo-1524758631624-e2822e304c36` |
| `strip-1.jpg`       | `photo-1497366754035-f200968a6e72` |
| `strip-2.jpg`       | `photo-1505373877841-8d25f7d46678` |
| `strip-3.jpg`       | `photo-1517245386807-bb43f82c33c4` |
| `strip-4.jpg`       | `photo-1531482615713-2afd69097998` |
| `strip-5.jpg`       | `photo-1516321318423-f06f85e504b3` |
| `strip-6.jpg`       | `photo-1587825140708-dfaf72ae4b04` |

Pour **remplacer une photo** : dépose ton fichier sous le même nom (les
valeurs du tableau ci-dessus deviennent alors obsolètes — mets-les à jour).
Le repli sable de `Photo` s'affiche tant que le fichier est absent.

## Autres sources gratuites

- **Unsplash** — <https://unsplash.com/s/photos/conference-room>
- **Pexels** — <https://www.pexels.com/search/meeting%20room/> — attribution non obligatoire
- **Pixabay** — <https://pixabay.com/images/search/meeting-room/>
- **Openverse** — <https://openverse.org/> — agrégateur avec filtre de licence

Conseil : photos claires, désaturées, cadrage large — cohérent avec le thème
éditorial crème/sable (`docs/charte-graphique.md`).
