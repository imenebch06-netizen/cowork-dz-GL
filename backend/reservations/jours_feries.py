"""Vérification des jours fériés algériens, sans accès base de données.

Les jours fériés fixes sont lus depuis ``jours_feries_dz.json`` (contrat
``est_ferie(date)`` de DOC-01 / diagramme de séquence). Les fêtes mobiles
religieuses pourront être ajoutées via un calendrier annuel ou un cache
dédiqué (US-16).
"""

from __future__ import annotations

import json
from datetime import date
from functools import lru_cache
from pathlib import Path

FICHIER_JOURS_FERIES = Path(__file__).with_name("jours_feries_dz.json")


@lru_cache(maxsize=1)
def jours_feries_fixes() -> frozenset[str]:
    """Retourne les dates fixes « MM-JJ » du fichier JSON."""
    data = json.loads(FICHIER_JOURS_FERIES.read_text(encoding="utf-8"))
    return frozenset(data["dates"])


def est_ferie(jour: date) -> bool:
    """Indique si ``jour`` est un jour férié fixe en Algérie."""
    return jour.strftime("%m-%d") in jours_feries_fixes()
