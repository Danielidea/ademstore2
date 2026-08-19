"""Product endpoint tests."""

from decimal import Decimal

import pytest


def test_create_product(client):
    """Test creating a product."""
    response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["reference"] == "COCA001"
    assert data["name"] == "Coca-Cola 50cl"
    assert data["normal_price"] == "500.00"
    assert "id" in data
    assert "created_at" in data


def test_create_product_duplicate_reference(client):
    """Test creating a product with duplicate reference returns 409."""
    client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    
    response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 33cl",
            "image_url": None,
            "normal_price": "300.00",
        },
    )
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_get_products(client):
    """Test getting list of products."""
    client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    client.post(
        "/api/products",
        json={
            "reference": "FANTA001",
            "name": "Fanta Orange 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    
    response = client.get("/api/products")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert data[0]["reference"] == "COCA001"
    assert data[1]["reference"] == "FANTA001"


def test_get_product_by_id(client):
    """Test getting a product by ID."""
    create_response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    product_id = create_response.json()["id"]
    
    response = client.get(f"/api/products/{product_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == product_id
    assert data["reference"] == "COCA001"


def test_get_product_not_found(client):
    """Test getting a non-existent product returns 404."""
    response = client.get("/api/products/99999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"]


def test_update_product(client):
    """Test updating a product."""
    create_response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    product_id = create_response.json()["id"]
    
    response = client.put(
        f"/api/products/{product_id}",
        json={
            "name": "Coca-Cola 50cl (Updated)",
            "normal_price": "550.00",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Coca-Cola 50cl (Updated)"
    assert data["normal_price"] == "550.00"
    assert data["reference"] == "COCA001"  # Unchanged


def test_update_product_not_found(client):
    """Test updating a non-existent product returns 404."""
    response = client.put(
        "/api/products/99999",
        json={"name": "Updated Name"},
    )
    assert response.status_code == 404


def test_update_product_duplicate_reference(client):
    """Test updating product with duplicate reference returns 409."""
    client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    create_response = client.post(
        "/api/products",
        json={
            "reference": "FANTA001",
            "name": "Fanta Orange 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    product_id = create_response.json()["id"]
    
    response = client.put(
        f"/api/products/{product_id}",
        json={"reference": "COCA001"},
    )
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_delete_product(client):
    """Test deleting a product."""
    create_response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    product_id = create_response.json()["id"]
    
    response = client.delete(f"/api/products/{product_id}")
    assert response.status_code == 204
    
    # Verify product is deleted
    get_response = client.get(f"/api/products/{product_id}")
    assert get_response.status_code == 404


def test_delete_product_not_found(client):
    """Test deleting a non-existent product returns 404."""
    response = client.delete("/api/products/99999")
    assert response.status_code == 404


def test_create_product_invalid_price(client):
    """Test creating a product with invalid price returns 422."""
    response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "-100.00",
        },
    )
    assert response.status_code == 422


def test_create_product_empty_reference(client):
    """Test creating a product with empty reference returns 422."""
    response = client.post(
        "/api/products",
        json={
            "reference": "",
            "name": "Coca-Cola 50cl",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    assert response.status_code == 422


def test_create_product_empty_name(client):
    """Test creating a product with empty name returns 422."""
    response = client.post(
        "/api/products",
        json={
            "reference": "COCA001",
            "name": "",
            "image_url": None,
            "normal_price": "500.00",
        },
    )
    assert response.status_code == 422
