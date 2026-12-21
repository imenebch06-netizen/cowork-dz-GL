# DOC-01 — Diagramme de cas d'utilisation (Salles, Disponibilités & Fériés)

```mermaid
flowchart LR
    Visiteur["Visiteur / Étudiant"]
    Gestionnaire["Gestionnaire (Propriétaire)"]
    MembreB["Module Réservations & Tarifs<br/>(Membre B)"]
    MembreC["Module Auth & Sécurité<br/>(Membre C)"]
    SourceFeries["Source Jours Fériés DZ<br/>(jours_feries_dz.json / Nager.Date)"]

    subgraph PerimetreMembreA["DZ-Cowork — Périmètre Membre A (Salles, Disponibilités & Fériés)"]
        UC1["Consulter la liste et le détail des salles<br/>(US-07)"]
        UC2["Rechercher des salles disponibles<br/>(date, plage horaire — US-08)"]
        UC3["Créer / modifier / supprimer une salle<br/>(capacité, équipements — US-06)"]
        UC4["Consulter les réservations de ses salles<br/>(US-17)"]
        UC5["Vérifier auth, rôle & appartenance<br/>(get_current_user / require_role)"]
        UC6["Exclure les créneaux chevauchants"]
        UC7["Vérifier si la date est fériée<br/>(contrat est_ferie(date))"]
        UC8["Importer & mettre en cache<br/>les jours fériés (timeout — US-16)"]
        UC9["Utiliser le calendrier local de repli<br/>(si API indisponible)"]
        UC10["Bloquer / signaler les salles fermées<br/>(jour férié — US-16)"]
    end

    Visiteur --> UC1
    Visiteur --> UC2

    Gestionnaire --> UC1
    Gestionnaire --> UC2
    Gestionnaire --> UC3
    Gestionnaire --> UC4

    UC3 -.->|"«include»"| UC5
    UC4 -.->|"«include»"| UC5
    UC2 -.->|"«include»"| UC6
    UC2 -.->|"«include»"| UC7
    UC7 -.->|"«include»"| UC8

    UC9 -.->|"«extend»"| UC8
    UC10 -.->|"«extend»"| UC2

    MembreC --> UC5
    MembreB --> UC7
    SourceFeries --> UC8
```