"""Fixtures partagées par les tests du backend."""

import pytest


@pytest.fixture(autouse=True)
def media_root_temporaire(settings, tmp_path):
    """Écrit les fichiers uploadés dans un dossier temporaire, pas dans media/."""
    settings.MEDIA_ROOT = tmp_path
