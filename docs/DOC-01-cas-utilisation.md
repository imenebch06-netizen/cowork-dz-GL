# DOC-01 — Diagramme de cas d'utilisation (Salles, Disponibilités & Fériés)

> Brouillon Jour 2 — à valider par l'équipe avant la fin de la semaine 1.
> Référence ticket à compléter avant merge : `Closes #<ID>`.

```mermaid
flowchart LR
    Visiteur["Visiteur / Étudiant"]
    Gestionnaire["Gestionnaire (Propriétaire)"]
    MembreB["Membre B (Réservations / Tarifs)"]
    SourceFeries["Source Jours Fériés DZ\n(JSON / Nager.Date / Repli local)"]

    subgraph PerimetreSalles["DZ-Cowork — Salles, Disponibilités & Fériés"]
        UC1["Consulter la liste et le détail des salles"]
        UC2["Rechercher des salles disponibles\n(date, plage horaire, hors fériés)"]
        UC3["Créer / modifier / supprimer une salle\n(RBAC + appartenance)"]
        UC4["Consulter les réservations de ses salles"]
        UC5["Importer & mettre en cache\nles jours fériés (timeout + repli)"]
        UC6["Bloquer / signaler les jours fériés\n(contrat est_ferie(date))"]
    end

    Visiteur --> UC1
    Visiteur --> UC2

    Gestionnaire --> UC1
    Gestionnaire --> UC2
    Gestionnaire --> UC3
    Gestionnaire --> UC4

    UC2 -.->|"<<include>>"| UC6
    UC3 -.->|"<<include>>"| UC6
    SourceFeries --> UC5
    UC6 -.->|"<<include>>"| UC5
    MembreB --> UC6
```