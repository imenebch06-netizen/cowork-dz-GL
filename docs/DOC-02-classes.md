# DOC-02 — Diagramme de classes (Modèle de données DZ-Cowork)


```mermaid
classDiagram
    class RoleUtilisateur {
        <<enumeration>>
        ETUDIANT
        GESTIONNAIRE
    }

    class StatutReservation {
        <<enumeration>>
        CONFIRMEE
        EN_COURS
        TERMINEE
        ANNULEE
    }

    class Utilisateur {
        +UUID id
        +string email
        +string mot_de_passe_hash
        +string nom
        +string prenom
        +RoleUtilisateur role
        +datetime date_creation
        +verifier_mot_de_passe(mdp) bool
        +est_email_universitaire() bool
        +est_gestionnaire() bool
    }

    class Salle {
        +UUID id
        +UUID proprietaire_id
        +string nom
        +int capacite
        +Decimal tarif_horaire
        +string description
        +bool fermee_jours_feries
        +bool est_active
        +datetime cree_le
        +datetime modifie_le
        +est_disponible(debut, fin) bool
        +appartient_a(utilisateur) bool
    }

    class Equipement {
        +UUID id
        +string nom
    }

    class JourFerie {
        +UUID id
        +date date_ferie
        +string libelle
        +string source
        +datetime importe_le
        +est_ferie(date_cible) bool$
    }

    class Reservation {
        +UUID id
        +UUID etudiant_id
        +UUID salle_id
        +datetime debut
        +datetime fin
        +StatutReservation statut
        +Decimal tarif_base
        +Decimal montant_reduction
        +Decimal tarif_final
        +bool tarif_ferie_applique
        +datetime cree_le
        +calculer_tarif() Decimal
        +annuler() void
        +est_active() bool
        +chevauche(autre) bool
    }

    Utilisateur ..> RoleUtilisateur : role
    Reservation ..> StatutReservation : statut
    Utilisateur "1" --> "0..*" Salle : possede
    Salle "0..*" -- "0..*" Equipement : dispose_de
    Utilisateur "1" --> "0..*" Reservation : effectue
    Salle "1" --> "0..*" Reservation : concerne
    Salle ..> JourFerie : verifie blocage
    Reservation ..> JourFerie : applique tarif
```

## Contraintes BDD, index et répartition

| Classe | App Django / Membre | Index et contraintes clés |
| :--- | :--- | :--- |
| `Utilisateur` | `accounts` (Membre C) | `email` unique et indexé ; mot de passe haché (`bcrypt` / `argon2`). |
| `Salle` | `salles` (Membre A) | Index sur `proprietaire_id`, `capacite`, `est_active` ; relation N-N normalisée avec `Equipement`. |
| `Equipement` | `salles` (Membre A) | `nom` unique. |
| `JourFerie` | `salles` (Membre A) | `date_ferie` unique et indexé ; cache de `jours_feries_dz.json` / Nager.Date / repli local ; contrat `est_ferie(date_cible)` exposé à Membre B. |
| `Reservation` | `reservations` (Membre B) | Index sur `etudiant_id`, `salle_id`, `debut`, `fin`, `statut` ; contrainte d'exclusion PostgreSQL (`btree_gist`) anti-chevauchement sur `(salle_id, [debut, fin))` ; montants en `Decimal` ; quota de 2 réservations actives. |