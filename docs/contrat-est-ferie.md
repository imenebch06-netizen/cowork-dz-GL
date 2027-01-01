# Contrat `est_ferie(date)` — module `salles` (US-16)

Ce contrat est exposé par **Membre A** au module `reservations` / tarifs
(**Membre B**). Il est disponible dès le merge de la branche
`feat/US-16-jours-feries`, **sans attendre l'application de la migration**
(voir ci-dessous).

## Import et signature

```python
from datetime import date, datetime

from salles.jours_feries import est_ferie, obtenir_jour_ferie

est_ferie(date(2026, 1, 1))  # True
est_ferie(date(2026, 12, 28))  # False
```

```python
def est_ferie(date_cible: date | datetime) -> bool:
    """Indique si la date (en heure d'Alger) est un jour férié algérien."""
```

`JourFerie.est_ferie(date_cible)` est également disponible (méthode statique
déléguant au même service, conformément à `docs/DOC-02-classes.md`).

## Comportement garanti

1. **Aucune lecture en base de données** : la règle ne dépend pas de la table
   `jours_feries` ni d'une migration appliquée (cf. `docs/uml/sequence.md` :
   le jour férié est vérifié avant la transaction).
2. **Cache Django 24 h** (`dz_cowork:jours_feries:<annee>`), puis API publique
   Nager.Date `https://date.nager.at/api/v3/PublicHolidays/<annee>/DZ` avec
   un timeout de **3 s**, puis **repli local** sur
   `backend/salles/data/jours_feries_dz.json`. Le cache par défaut de Django
   est `LocMemCache` (par processus) ; une configuration `CACHES` partagée
   réduit d'autant les appels à l'API.
3. **Aucune exception réseau ne remonte à l'appelant** : en cas de timeout,
   d'erreur HTTP ou de JSON invalide, un `logger.warning` est émis et le
   calendrier local est utilisé. `est_ferie` renvoie toujours un `bool`.
4. **Fuseau** : un `datetime` aware est converti en `Africa/Algiers` (UTC+1
   fixe, repli `UTC+1` si `tzdata` absent) avant d'en extraire la date. Un
   `datetime` naïf est supposé déjà en heure locale d'Alger.
   - `datetime(2026, 1, 1, 0, 30, tzinfo=UTC)` → `01:30` à Alger → `True`.
   - `datetime(2025, 12, 31, 23, 30, tzinfo=UTC)` → `00:30` à Alger le
     1er janvier 2026 → `True`.
5. **Dates couvertes** : 5 jours fériés fixes légaux (1er janvier, 12 janvier
   Yennayer, 1er mai, 5 juillet, 1er novembre) + fêtes religieuses pour 2026
   et 2027, avec **3 jours pour l'Aïd el-Fitr et 3 jours pour l'Aïd el-Adha**
   (soit 14 jours par an). Nager.Date ne publie pour l'Algérie que les jours
   fixes : les dates religieuses estimées du fichier local sont donc
   **toujours** conservées, même lorsque l'API répond.

## Utilisation côté Membre B

Blocage avant transaction (conformément au diagramme de séquence) :

```python
from salles.jours_feries import est_ferie

if est_ferie(debut):
    raise ValidationError("Réservation impossible un jour férié.")  # HTTP 400
```

Tarif férié (`Reservation.tarif_ferie_applique`) :

```python
from salles.jours_feries import est_ferie

tarif_ferie_applique = est_ferie(debut)
```

Pour obtenir le libellé (ou `None` si la date n'est pas fériée) :

```python
jour = obtenir_jour_ferie(debut)
if jour:
    # {"date_ferie": "2026-01-01", "libelle": "Nouvel An",
    #  "source": "NAGER_DATE", "est_approximatif": False}
    libelle = jour["libelle"]
```

## Week-end algérien (vendredi–samedi) et non-cumul des majorations

En Algérie, le **week-end est vendredi–samedi** (dimanche à jeudi sont des
jours ouvrés). Un jour férié peut donc tomber un jour de week-end : en 2027,
`2027-01-01` (Nouvel An) est un **vendredi** et `2027-05-01` (Fête du Travail)
un **samedi**.

`est_ferie(date)` renvoie uniquement un booléen indépendant du jour de la
semaine : c'est à **`pricing.py`** (Membre B) de gérer ces coïncidences afin
d'**éviter tout double cumul de majoration week-end + majoration férié**
(par exemple en n'appliquant qu'une seule majoration, la plus élevée, ou en
excluant les jours fériés de la majoration week-end). Ne pas additionner les
deux majorations sur ces dates.

## API et administration

- `GET /api/salles/jours-feries/?annee=2026` : lecture publique du calendrier
  (`AllowAny`), année par défaut = année courante en heure d'Alger, `400` en
  français si `annee` n'est pas un entier entre 1900 et 2100.
- `python manage.py import_jours_feries --annee 2026 [--offline] [--forcer]` :
  peuple la table `JourFerie` de façon idempotente (`update_or_create`) pour
  consultation/audit dans l'admin Django.
- **Migration à appliquer après merge** : `salles/migrations/0003_jourferie.py`
  crée la table `jours_feries` (`date_ferie` unique et indexée). À exécuter
  sur Neon via `python manage.py migrate` lors du déploiement. Elle n'est pas
  nécessaire au bon fonctionnement de `est_ferie(date)`.

## Réserve importante sur les dates religieuses

Les dates d'Aïd el-Fitr, Aïd el-Adha, 1er Muharram, Achoura et Mawlid pour
2026 et 2027 sont des **estimations** (`est_approximatif: true`) établies à
partir du calendrier public de référence. Elles doivent être **confirmées
officiellement** chaque année par décret du Ministère des Affaires religieuses
et des Wakfs, puis corrigées dans `backend/salles/data/jours_feries_dz.json`
avant mise en production (et le cache Django vidé). Comme `est_ferie` ne lit
pas la table `JourFerie`, une correction faite uniquement dans l'administration
n'a pas d'effet sur le calcul.

## État d'intégration (vérifié)

- **Backend disponibilité (US-16, branché)** : `backend/salles/disponibilite.py`
  appelle `obtenir_jour_ferie(date)` et exclut les salles
  `fermee_jours_feries=True` lorsqu'un jour férié est détecté (sans requête SQL
  supplémentaire).
- **Frontend disponibilité (US-16, branché)** : la page
  `/salles/disponibilite` affiche un bandeau « Jour férié » (et mention
  « Date estimative à confirmer » si `est_approximatif=true`) et adapte l'état
  vide ; un échec de récupération du calendrier ne casse pas la recherche.
- **Module réservations/tarifs (état après PR #67, `6d8de54`, mergée sur `main`)** :
  `backend/reservations/services.py` consomme désormais `salles.jours_feries.est_ferie`
  (source unique ; doublon `backend/reservations/jours_feries.py` / `jours_feries_dz.json`
  supprimé). Le blocage férié et le tarif appliquent un multiplicateur unique
  (jour férié +30 % prioritaire, sinon week-end algérien vendredi-samedi +20 %,
  sans cumul), avec tests couvrant la fête religieuse estimative `2027-03-10`.
  Rappels : les dates religieuses restent estimatives (`est_approximatif: true`,
  à confirmer par décret officiel) ; le cache est par processus (`LocMemCache`)
  tant qu'un cache partagé (`CACHES`) n'est pas configuré en prod ; la migration
  `salles/migrations/0003_jourferie.py` doit être appliquée sur Neon (la table
  n'est pas requise par `est_ferie()`).
