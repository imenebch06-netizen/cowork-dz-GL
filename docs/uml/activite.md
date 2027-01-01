# Diagramme d'activité : anti-chevauchement et tarif dynamique

Ce document décrit l'enchaînement des traitements lors d'une demande de
réservation (création ou aperçu tarifaire) : validation des règles métier,
calcul dynamique du tarif et garantie d'absence de chevauchement.

Références : `docs/uml/sequence.md` (DOC-03), `docs/uml/etats_transitions.md`
(DOC-04), `backend/reservations/services.py` et `backend/reservations/pricing.py`.

## Diagramme

```mermaid
flowchart TD
    A(["Début : demande de réservation"]) --> B["POST /api/reservations/ ou GET /api/reservations/apercu-tarif/"]
    B --> C{"JWT valide ?"}
    C -- "Non" --> E401["401 Authentification requise"]

    subgraph VALIDATION["Validations métier (services.py, avant transaction)"]
        C -- "Oui" --> D["Valider salle, debut, fin (serializer)"]
        D --> E{"fin > début ?"}
        E -- "Non" --> E400a["400 La fin doit être postérieure au début"]
        E -- "Oui" --> F{"Salle active ?"}
        F -- "Non" --> E400b["400 Salle indisponible à la réservation"]
        F -- "Oui" --> G{"début > maintenant et même journée locale ?"}
        G -- "Non" --> E400c["400 Créneau dans le passé ou sur deux jours"]
        G -- "Oui" --> H{"salle.fermee_jours_feries ET est_ferie(date) ?"}
        H -- "Oui" --> E400d["400 Réservation impossible un jour férié"]
        H -- "Non" --> I{"début/fin dans heure_ouverture..heure_fermeture ?"}
        I -- "Non" --> E400e["400 Créneau hors horaires d'ouverture"]
    end

    subgraph TARIF["Tarif dynamique (pricing.py — fonction pure, sans base de données)"]
        I -- "Oui" --> J0{"jour férié (est_ferie) ?"}
        J0 -- "Oui" --> J0b["multiplicateur = 1.30 (+30 %)"]
        J0 -- "Non" --> J0c{"vendredi ou samedi ?"}
        J0c -- "Oui" --> J0d["multiplicateur = 1.20 (+20 %)"]
        J0c -- "Non" --> J0e["multiplicateur = 1.00"]
        J0b --> J1["durée = (fin - début) en minutes"]
        J0d --> J1
        J0e --> J1
        J1 --> J2["base = durée / 60 × tarif_horaire × multiplicateur"]
        J2 --> J3["minutes heures creuses = intersection avec [08:00, 11:00["]
        J3 --> J4["réduction heures creuses = 30 % au prorata de ces minutes"]
        J1 --> J5["réduction email universitaire = 30 % de la base"]
        J4 --> J6["réduction = max(heures creuses, universitaire) : jamais cumulées"]
        J5 --> J6
        J6 --> J7["tarif_final = base - réduction, arrondi au centime (ROUND_HALF_UP)"]
    end

    J7 --> K{"Mode aperçu ?"}
    K -- "Oui" --> K2["200 Détail du tarif (aucune écriture en base)"]
    K2 --> Z(["Fin"])
    K -- "Non" --> M["BEGIN transaction"]

    subgraph ANTI_CHEVAUCHEMENT["Algorithme anti-chevauchement (transaction PostgreSQL)"]
        M --> N["SELECT ... FOR UPDATE sur la salle et l'utilisateur"]
        N --> O["Synchroniser les statuts + compter les réservations actives du client"]
        O --> P{"actives >= 2 ?"}
        P -- "Oui" --> R1["ROLLBACK"]
        R1 --> E400f["400 Limite de 2 réservations actives atteinte"]
        P -- "Non" --> Q["Rechercher une réservation active qui croise [début, fin) sur la salle"]
        Q --> R{"Chevauchement préalable ?"}
        R -- "Oui" --> R2["ROLLBACK"]
        R2 --> E409["409 Cette salle est déjà réservée sur ce créneau"]
        R -- "Non" --> S["INSERT réservation (statut A_VENIR, tarif calculé serveur)"]
        S --> T{"Contrainte EXCLUDE USING GIST respectée ?"}
        T -- "Non : IntegrityError" --> R3["ROLLBACK"]
        R3 --> E409
        T -- "Oui" --> U["COMMIT"]
    end

    U --> V["201 Réservation créée"]
    V --> Z

    E401 --> Z
    E400a --> Z
    E400b --> Z
    E400c --> Z
    E400d --> Z
    E400e --> Z
    E400f --> Z
    E409 --> Z
```

## Algorithme anti-chevauchement

Le principe est **défense en profondeur** : le service vérifie les conflits
avant l'insertion, et PostgreSQL garantit l'atomicité en dernier rempart.

1. **Verrouillage** : `Salle.objects.select_for_update()` et
   `get_user_model().objects.select_for_update()` sérialisent les demandes
   concurrentes portant sur la même salle ou le même utilisateur.
2. **Statuts synchronisés** : les réservations `A_VENIR` dont le créneau a
   débuté passent en `EN_COURS`, puis `TERMINEE` après la fin, avant tout
   comptage. Seules `A_VENIR` et `EN_COURS` sont dites **actives**.
3. **Quota** : au plus 2 réservations actives par utilisateur (sinon 400).
4. **Pré-contrôle** : recherche d'une réservation active sur la même salle avec
   `debut < fin_demandee` ET `fin > debut_demande` (intervalles `[début, fin)`,
   deux créneaux contigus sont donc autorisés).
5. **Contrainte d'exclusion atomique** : `reservation_no_overlap_active`
   (`EXCLUDE USING gist (salle WITH =, tstzrange(debut, fin, '[)') WITH &&)`
   où `statut IN ('A_VENIR', 'EN_COURS')`). Si deux requêtes passent le
   pré-contrôle en même temps, un seul `INSERT` réussit ; l'autre lève un
   `IntegrityError` traduit en **409**. Extension `btree_gist` requise.
6. **Annulation** : passer une réservation en `ANNULEE` la retire de
   l'ensemble des réservations actives, ce qui libère immédiatement le créneau
   et une place dans le quota.

| Erreur | Condition | Code HTTP |
| --- | --- | --- |
| Jour férié | `salle.fermee_jours_feries` et `est_ferie(date)` (calendrier de `salles`) | 400 |
| Quota | 2 réservations actives déjà présentes | 400 |
| Créneau / horaires | passé, deux journées, hors `heure_ouverture..heure_fermeture`, salle inactive | 400 |
| Chevauchement | `IntegrityError` sur `reservation_no_overlap_active` ou pré-contrôle | 409 |

## Tarif dynamique

`calculate_reservation_price()` est une **fonction pure** (aucun accès base,
aucun effet de bord) partagée par la création et l'aperçu tarifaire : le montant
est toujours calculé côté serveur, jamais fait confiance au client.

| Paramètre | Origine | Rôle |
| --- | --- | --- |
| `start`, `end` | créneau normalisé en heure d'Algérie (UTC+1) | durée et intersection heures creuses |
| `hourly_rate` | `salle.tarif_horaire` | tarif horaire de la salle |
| `has_university_email` | `utilisateur.est_email_universitaire()` | éligibilité à la réduction étudiante |
| `is_weekend_or_holiday` | `est_ferie(debut)` ou `debut.weekday() in (4, 5)` | drapeau `tarif_ferie_applique` |
| `weekend_holiday_multiplier` | `1.30` si férié, `1.20` si vendredi/samedi, sinon `1.00` | majoration unique, sans cumul |

La majoration est choisie par `services.py` à partir du calendrier unique de
`salles` (`est_ferie`) et du **week-end algérien (vendredi–samedi)** :
**+30 %** un jour férié, **+20 %** le week-end. Un seul multiplicateur est
transmis à la fonction pure : le jour férié prime lorsque les deux coïncident
(ex. `2027-01-01`, vendredi férié → `1.30`, jamais `1.20 × 1.30`). Un jour férié
est bloqué en amont (`400`) lorsque `salle.fermee_jours_feries` est actif,
conformément à DOC-03 et DOC-04 : le +30 % ne concerne que les salles
explicitement ouvertes les jours fériés.

Règles :

- `base = (durée_minutes / 60) × tarif_horaire × multiplicateur`, arrondie au centime ;
- fenêtre **heures creuses** `[08:00, 11:00[` : réduction de **30 %** au prorata
  des minutes effectivement dans la fenêtre ;
- **email universitaire** : réduction de **30 %** sur toute la durée ;
- **pas de cumul** : `reduction = max(reduction_heures_creuses, reduction_universitaire)`
  (au plus 30 %) ;
- `tarif_final = base - reduction`, arrondi au centime (`ROUND_HALF_UP`) et
  plafonné à `base`.

L'aperçu (`GET /api/reservations/apercu-tarif/`) exécute exactement les mêmes
validations et le même calcul, puis renvoie `duree_minutes`,
`heures_creuses_minutes`, `tarif_base`, `montant_reduction`, `tarif_final`,
`reduction_appliquee` et `tarif_ferie_applique` **sans aucune écriture en base**.
