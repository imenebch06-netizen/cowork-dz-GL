# DOC-01 — Diagramme de cas d'utilisation (Salles, Disponibilités & Fériés)


```mermaid
flowchart LR
    Visiteur["Visiteur / Étudiant"]
    Gestionnaire["Gestionnaire (Propriétaire)"]
    MembreB["Module Réservations & Tarifs\n(Membre B)"]
    MembreC["Module Auth & Sécurité\n(Membre C)"]
    SourceFeries["Source Jours Fériés DZ\n(jours_feries_dz.json / Nager.Date)"]

    subgraph PerimetreMembreA["DZ-Cowork — Périmètre Membre A (Salles, Disponibilités & Fériés)"]
        UC1["Consulter la liste et le détail des salles\n(US-07)"]
        UC2["Rechercher des salles disponibles\n(date, plage horaire — US-08)"]
        UC3["Créer / modifier / supprimer une salle\n(capacité, équipements — US-06)"]
        UC4["Consulter les réservations de ses salles\n(US-17)"]
        UC5["Vérifier auth, rôle & appartenance\n(get_current_user / require_role)"]
        UC6["Exclure les créneaux chevauchants"]
        UC7["Vérifier si la date est fériée\n(contrat est_ferie(date))"]
        UC8["Importer & mettre en cache\nles jours fériés (timeout — US-16)"]
        UC9["Utiliser le calendrier local de repli\n(si API indisponible)"]
        UC10["Bloquer / signaler les salles fermées\n(jour férié — US-16)"]
    end

    Visiteur --> UC1
    Visiteur --> UC2

    Gestionnaire --> UC1
    Gestionnaire --> UC2
    Gestionnaire --> UC3
    Gestionnaire --> UC4

    UC3 -.->|"<<include>>"| UC5
    UC4 -.->|"<<include>>"| UC5
    UC2 -.->|"<<include>>"| UC6
    UC2 -.->|"<<include>>"| UC7
    UC7 -.->|"<<include>>"| UC8

    UC9 -.->|"<<extend>>"| UC8
    UC10 -.->|"<<extend>>"| UC2

    MembreC --> UC5
    MembreB --> UC7
    SourceFeries --> UC8
```