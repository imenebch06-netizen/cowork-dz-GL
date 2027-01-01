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
        UC3["Créer / modifier / supprimer une salle<br/>(capacité, équipements, photos — US-06)"]
        UC4["Consulter les réservations de ses salles<br/>(US-17)"]
        UC5["Vérifier JWT, rôle et appartenance<br/>(JWTAuthentication + permissions DRF)"]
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

## Correspondance avec l'implémentation réelle

- **UC1 (US-07)** : `GET /api/salles/` et `GET /api/salles/{id}/` (`salles.views.SalleViewSet`, lecture publique des salles actives) ; pages frontend `/salles` et `/salles/:id`.
- **UC2 (US-08)** : `GET /api/salles/disponibles/?date=&heure_debut=&heure_fin=...` (`salles.views.SallesDisponiblesView` / `salles.disponibilite.rechercher_salles_disponibles`) ; page frontend `/salles/disponibilite`.
- **UC3 (US-06)** : CRUD `POST/PATCH/PUT/DELETE /api/salles/` + images (`/api/salles/{salle_id}/images/`, `/upload/`) ; pages frontend `/gestion` et `/gestion/salles` (gestionnaire).
- **UC4 (US-17)** : consultation côté gestionnaire des réservations de ses salles via `/api/reservations/` (filtrage par propriétaire côté backend) et `/api/reservations/tableau-de-bord/` ; page frontend `/gestion/reservations` (protégée par rôle gestionnaire).
- **UC5** : authentification JWT DRF (`rest_framework_simplejwt.authentication.JWTAuthentication`) et contrôles d'accès DRF (`IsAuthenticated`, `IsGestionnaireOrAdmin`, `IsSalleOwnerOrReadOnly` / `IsGestionnaire` selon l'action), avec vérification d'appartenance `Salle.appartient_a()` / filtrage par `proprietaire`.
- **UC6-UC10 (US-08/US-16)** : exclusion des chevauchements par sous-requête `Exists` sur les réservations actives ; contrat `salles.jours_feries.est_ferie/obtenir_jour_ferie` (cache Django, Nager.Date timeout 3 s, repli local `jours_feries_dz.json`) ; endpoint `GET /api/salles/jours-feries/`.