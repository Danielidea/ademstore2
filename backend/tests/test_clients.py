"""Client endpoint tests."""

import pytest


def test_create_client(client):
    """Test creating a client."""
    response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Jean Dupont"
    assert data["phone"] == "690000000"
    assert "id" in data
    assert "created_at" in data


def test_create_client_without_phone(client):
    """Test creating a client without phone (optional field)."""
    response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": None,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Jean Dupont"
    assert data["phone"] is None


def test_get_clients(client):
    """Test getting list of clients."""
    client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    client.post(
        "/api/clients",
        json={
            "name": "Marie Martin",
            "phone": "691111111",
        },
    )
    
    response = client.get("/api/clients")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert data[0]["name"] == "Jean Dupont"
    assert data[1]["name"] == "Marie Martin"


def test_get_client_by_id(client):
    """Test getting a client by ID."""
    create_response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    client_id = create_response.json()["id"]
    
    response = client.get(f"/api/clients/{client_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == client_id
    assert data["name"] == "Jean Dupont"


def test_get_client_not_found(client):
    """Test getting a non-existent client returns 404."""
    response = client.get("/api/clients/99999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"]


def test_update_client(client):
    """Test updating a client."""
    create_response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    client_id = create_response.json()["id"]
    
    response = client.put(
        f"/api/clients/{client_id}",
        json={
            "name": "Jean Dupont (Updated)",
            "phone": "692222222",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Jean Dupont (Updated)"
    assert data["phone"] == "692222222"


def test_update_client_not_found(client):
    """Test updating a non-existent client returns 404."""
    response = client.put(
        "/api/clients/99999",
        json={"name": "Updated Name"},
    )
    assert response.status_code == 404


def test_delete_client(client):
    """Test deleting a client."""
    create_response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    client_id = create_response.json()["id"]
    
    response = client.delete(f"/api/clients/{client_id}")
    assert response.status_code == 204
    
    # Verify client is deleted
    get_response = client.get(f"/api/clients/{client_id}")
    assert get_response.status_code == 404


def test_delete_client_not_found(client):
    """Test deleting a non-existent client returns 404."""
    response = client.delete("/api/clients/99999")
    assert response.status_code == 404


def test_create_client_empty_name(client):
    """Test creating a client with empty name returns 422."""
    response = client.post(
        "/api/clients",
        json={
            "name": "",
            "phone": "690000000",
        },
    )
    assert response.status_code == 422


def test_update_client_partial(client):
    """Test partial update of a client."""
    create_response = client.post(
        "/api/clients",
        json={
            "name": "Jean Dupont",
            "phone": "690000000",
        },
    )
    client_id = create_response.json()["id"]
    
    response = client.put(
        f"/api/clients/{client_id}",
        json={"phone": "693333333"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Jean Dupont"  # Unchanged
    assert data["phone"] == "693333333"
