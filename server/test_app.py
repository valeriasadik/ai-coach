from fastapi.testclient import TestClient

from server.app import create_app


def test_health_answers_without_signing_in() -> None:
    response = TestClient(create_app()).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_every_route_lives_under_api() -> None:
    """Anything outside `/api` belongs to the site and never reaches this server."""
    paths = create_app().openapi()["paths"]

    assert paths
    assert all(path.startswith("/api/") for path in paths)
