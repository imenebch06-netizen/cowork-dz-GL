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
```

## États

| État | Signification |
| --- | --- |
| A_VENIR | La réservation est créée, le créneau n'a pas commencé. |
| EN_COURS | Le créneau a commencé et n'est pas fini. |
| TERMINEE | Le créneau est passé. |
| ANNULEE | La réservation a été annulée avant son début. |

## Transitions autorisées et conditions de garde

| De | Vers | Événement | Condition de garde |
| --- | --- | --- | --- |
| (création) | A_VENIR | créer | créneau libre dans la salle, quota de 2 réservations actives non atteint, jour non férié |
| A_VENIR | EN_COURS | début du créneau | heure actuelle >= heure de début (automatique) |
| A_VENIR | ANNULEE | annuler | utilisateur propriétaire de la réservation, heure actuelle < heure de début |
| EN_COURS | TERMINEE | fin du créneau | heure actuelle >= heure de fin (automatique) |

## Transitions interdites

- EN_COURS vers ANNULEE : on ne peut pas annuler une réservation déjà commencée.
- TERMINEE vers tout autre état.
- ANNULEE vers tout autre état.