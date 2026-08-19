"""Health check endpoint tests."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check_returns_200() -> None:
    response = client.get("/")
    assert response.status_code == 200


def test_health_check_returns_message() -> None:
    response = client.get("/")
    assert response.json() == {"message": "Adem$tore API is running"}
