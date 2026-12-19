# Diagramme d'états-transitions d'une réservation

## Diagramme

```mermaid
stateDiagram-v2
    [*] --> A_VENIR : créer la réservation
    A_VENIR --> EN_COURS : début du créneau atteint
    A_VENIR --> ANNULEE : annuler avant le début
    EN_COURS --> TERMINEE : fin du créneau atteinte
    TERMINEE --> [*]
    ANNULEE --> [*]

    note right of A_VENIR : réservation ACTIVE
    note right of EN_COURS : réservation ACTIVE
```

## Définition d'une réservation active

Une réservation est **active** si son état est **A_VENIR** ou **EN_COURS**.
Une réservation TERMINEE ou ANNULEE n'est plus active : elle ne compte plus
dans le quota.

Choix retenu par l'équipe : une réservation en cours occupe encore une salle,
elle compte donc dans le quota.

## États

| État | Signification | Active ? |
| --- | --- | --- |
| A_VENIR | La réservation est créée, le créneau n'a pas commencé. | Oui |
| EN_COURS | Le créneau a commencé et n'est pas fini. | Oui |
| TERMINEE | Le créneau est passé. | Non |
| ANNULEE | La réservation a été annulée avant son début. | Non |

## Transitions autorisées et conditions de garde

| De | Vers | Événement | Condition de garde |
| --- | --- | --- | --- |
| (création) | A_VENIR | créer | créneau libre dans la salle (pas de chevauchement), quota de 2 réservations actives non atteint, jour non férié |
| A_VENIR | EN_COURS | début du créneau | heure actuelle >= heure de début (automatique) |
| A_VENIR | ANNULEE | annuler | utilisateur propriétaire de la réservation, heure actuelle < heure de début |
| EN_COURS | TERMINEE | fin du créneau | heure actuelle >= heure de fin (automatique) |

## Transitions interdites

- Créer une réservation sur un créneau déjà occupé dans la même salle : refusé (409).
- Créer une 3e réservation active pour un même client : refusé.
- EN_COURS vers ANNULEE : on ne peut pas annuler une réservation déjà commencée.
- TERMINEE vers tout autre état.
- ANNULEE vers tout autre état.

Le détail de la vérification de ces conditions (ordre, erreurs 400 et 409) est décrit dans le diagramme de séquence DOC-03.