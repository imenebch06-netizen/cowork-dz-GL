"""Tests de l'endpoint de santé."""


def test_health_check_returns_ok(client):
    """L'API répond 200 avec le statut attendu."""
    response = client.get("/api/health/")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
