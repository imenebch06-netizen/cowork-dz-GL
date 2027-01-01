# DOC-02 — Diagramme de classes (Modèle de données DZ-Cowork)

Diagramme aligné sur les modèles ORM Django réels (`backend/accounts/models.py`, `backend/salles/models.py`, `backend/reservations/models.py`). Les méthodes métier de disponibilité, tarif et transitions de réservation sont portées par les services (pas par les modèles ORM).

```mermaid
classDiagram
    class RoleUtilisateur {
        <<enumeration>>
        ETUDIANT
        GESTIONNAIRE
        ADMIN
    }

    class StatutReservation {
        <<enumeration>>
        A_VENIR
        EN_COURS
        TERMINEE
        ANNULEE
    }

    class SourceJourFerie {
        <<enumeration>>
        NAGER_DATE
        FICHIER_LOCAL
        MANUEL
    }

    class CategorieEquipement {
        <<enumeration>>
        CONNECTIVITE
        AUDIOVISUEL
        CONFORT
        SERVICES
    }

    class TypeSalle {
        <<enumeration>>
        OPEN_SPACE
        BOX_REVISION
        SALLE_REUNION
        BUREAU_PRIVE
        SALLE_CONFERENCE
    }

    class Utilisateur {
        +UUID id
        +string email UK
        +string password_hash
        +string nom
        +string prenom
        +RoleUtilisateur role
        +string occupation
        +string adresse
        +string telephone
        +int age nullable
        +string etudes
        +datetime date_creation
        +bool is_active
        +bool is_staff
        +est_gestionnaire() bool
        +est_admin() bool
        +est_email_universitaire() bool
    }

    class Salle {
        +UUID id
        +UUID proprietaire_id FK
        +string nom
        +int capacite
        +Decimal tarif_horaire
        +string description
        +bool fermee_jours_feries
        +bool est_active
        +TypeSalle type_salle
        +int surface_m2 nullable
        +string etage
        +string adresse
        +string ville
        +string wilaya
        +Decimal latitude nullable
        +Decimal longitude nullable
        +time heure_ouverture
        +time heure_fermeture
        +datetime cree_le
        +datetime modifie_le
        +appartient_a(utilisateur) bool
        +clean() void
    }

    class Equipement {
        +UUID id
        +string nom UK
        +CategorieEquipement categorie
    }

    class ImageSalle {
        +UUID id
        +UUID salle_id FK
        +URL url
        +string legende
        +bool est_principale
        +int ordre
        +datetime cree_le
    }

    class JourFerie {
        +UUID id
        +date date_ferie UK
        +string libelle
        +SourceJourFerie source
        +bool est_approximatif
        +datetime importe_le
        +est_ferie(date_cible) bool$
    }

    class Reservation {
        +UUID id
        +UUID etudiant_id FK
        +UUID salle_id FK
        +datetime debut
        +datetime fin
        +StatutReservation statut
        +Decimal tarif_base nullable
        +Decimal montant_reduction nullable
        +Decimal tarif_final nullable
        +bool tarif_ferie_applique
        +datetime cree_le
        +datetime modifie_le
        +est_active bool
        +duree_minutes int
        +clean() void
    }

    Utilisateur ..> RoleUtilisateur : role
    Reservation ..> StatutReservation : statut
    Equipement ..> CategorieEquipement : categorie
    Salle ..> TypeSalle : type_salle
    JourFerie ..> SourceJourFerie : source
    Utilisateur "1" --> "0..*" Salle : possede
    Salle "0..*" -- "0..*" Equipement : dispose_de
    Salle "1" --> "0..*" ImageSalle : contient
    Utilisateur "1" --> "0..*" Reservation : effectue
    Salle "1" --> "0..*" Reservation : concerne
    Salle ..> JourFerie : consulte_blocage
    Reservation ..> JourFerie : consulte_tarif
```

## Contraintes BDD, index et répartition

| Classe | App Django / Membre | Index et contraintes clés |
| :--- | :--- | :--- |
| `Utilisateur` (`accounts.User`) | `accounts` (Membre C) | `email` unique (identifiant de connexion) ; `role` indexé ; `date_creation` auto ; mot de passe haché **Argon2 uniquement** (`PASSWORD_HASHERS` = `Argon2PasswordHasher`, `backend/config/settings.py`). |
| `Salle` | `salles` (Membre A) | FK `proprietaire` indexée ; `est_active`, `type_salle`, `ville`, `wilaya` indexés ; index composites `idx_salle_capacite`, `idx_salle_active_cap (est_active, capacite)`, `idx_salle_ville_type (ville, type_salle)` ; `ordering = ["nom"]` ; validation `clean()` (horaire fin > ouverture, lat/lon renseignées ensemble). |
| `Equipement` | `salles` (Membre A) | `nom` unique ; `categorie` indexée ; `ordering = ["categorie", "nom"]`. |
| `ImageSalle` | `salles` (Membre A) | FK `salle` indexée ; contrainte d'unicité conditionnelle `uniq_salle_image_principale` (une seule image principale par salle) ; `ordering = ["-est_principale", "ordre", "cree_le"]`. |
| `JourFerie` | `salles` (Membre A) | `date_ferie` unique et indexée ; `est_approximatif` pour les fêtes religieuses estimées ; méthode statique `est_ferie(date_cible)` délègue au service `salles.jours_feries.est_ferie` (cache Django, Nager.Date, repli local JSON ; sans lecture DB). |
| `Reservation` | `reservations` (Membre B) | FK `etudiant` et `salle` indexées ; `statut` indexé ; `CheckConstraint reservation_fin_apres_debut` ; `ExclusionConstraint reservation_no_overlap_active` PostgreSQL (`btree_gist`, `tstzrange(debut, fin, '[)')`, `OVERLAPS`, condition `statut IN (A_VENIR, EN_COURS)`) ; montants `Decimal` ; `clean()` valide `fin > debut`. |

## Notes d'alignement (services / hors modèle)

- La recherche de disponibilité (US-08/US-16) est implémentée dans `salles.disponibilite.rechercher_salles_disponibles` (`select_related/prefetch_related`, sous-requête `Exists` anti-chevauchement, filtre jour férié) ; elle n'est pas une méthode `Salle.est_disponible()`.
- Le calcul tarifaire et les transitions métier (annulation, etc.) sont portés par le module `reservations` (services/serializers/views), pas par des méthodes ORM `Reservation.calculer_tarif()` / `chevauche()`.
- La logique « jour férié » exposée aux autres modules est le contrat `salles.jours_feries.est_ferie(date)` / `obtenir_jour_ferie(date)` ; `JourFerie` fournit la persistance/admin/audit.