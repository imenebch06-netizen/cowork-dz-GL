# Diagramme de séquence : réservation et conflit

## Diagramme

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Front as Frontend React
    participant API as API Django (view)
    participant Svc as Service reservations
    participant Fer as Jours fériés (fichier JSON ou cache)
    participant DB as PostgreSQL

    Client->>Front: choisit une salle et un créneau
    Front->>API: POST /api/reservations/ (JWT, salle, début, fin)
    API->>API: valide le JWT et les données (serializer)
    API->>Svc: create_reservation(user, salle, début, fin)

    Svc->>Svc: vérifie que le créneau est valide (début avant fin, dans le futur)
    Svc->>Fer: est_ferie(date)
    Fer-->>Svc: oui ou non

    alt jour férié
        Svc-->>API: erreur jour férié
        API-->>Front: 400 Réservation impossible un jour férié
        Front-->>Client: affiche le message
    else jour non férié
        Svc->>DB: BEGIN transaction
        Svc->>DB: compte les réservations actives du client
        DB-->>Svc: nombre de réservations actives

        alt quota atteint (2 réservations actives)
            Svc->>DB: ROLLBACK
            Svc-->>API: erreur de quota
            API-->>Front: 400 Limite de 2 réservations actives atteinte
            Front-->>Client: affiche le message
        else quota respecté
            Svc->>Svc: calcule le tarif
            Svc->>DB: INSERT réservation (statut A_VENIR)
            alt créneau libre
                DB-->>Svc: réservation créée
                Svc->>DB: COMMIT
                Svc-->>API: réservation
                API-->>Front: 201 Created (réservation, tarif)
                Front-->>Client: confirmation de la réservation
            else chevauchement détecté par la contrainte d'exclusion
                DB-->>Svc: IntegrityError (contrainte d'exclusion)
                Svc->>DB: ROLLBACK
                Svc-->>API: erreur de conflit
                API-->>Front: 409 Conflict Créneau déjà réservé
                Front-->>Client: propose un autre créneau
            end
        end
    end
```

## Explication

- Le client ne parle jamais directement à la base : la vue vérifie l'entrée, le service applique les règles métier et PostgreSQL a le dernier mot sur le chevauchement.
- Le jour férié est vérifié avant la transaction, auprès du fichier `jours_feries_dz.json` (ou de son cache). Cette règle ne dépend pas de la base.
- Le quota de 2 réservations actives est compté dans la transaction. Une réservation est active si elle est A_VENIR ou EN_COURS.
- Le chevauchement est détecté par la contrainte d'exclusion de PostgreSQL. Si deux clients réservent le même créneau en même temps, un seul `INSERT` réussit et l'autre reçoit l'erreur.
- En cas d'erreur dans la transaction, un `ROLLBACK` annule tout.
- Erreurs renvoyées : 400 pour le jour férié et le quota, 409 pour le chevauchement.