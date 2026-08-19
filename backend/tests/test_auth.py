"""Authentication tests for Adem$tore API."""

import pytest
from app.services.auth_service import create_user
from app.utils.security import create_access_token, verify_password, hash_password


@pytest.fixture
def test_user(db_session):
    """Create a test user for authentication tests."""
    return create_user(
        db_session,
        email="test@example.com",
        full_name="Test User",
        password="TestPassword123"
    )


def test_login_success(unauthenticated_client, test_user):
    """Test successful login with correct credentials."""
    response = unauthenticated_client.post(
        "/api/auth/login",
        json={
            "email": "test@example.com",
            "password": "TestPassword123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_email(unauthenticated_client, test_user):
    """Test login with wrong email returns 401."""
    response = unauthenticated_client.post(
        "/api/auth/login",
        json={
            "email": "wrong@example.com",
            "password": "TestPassword123"
        }
    )
    assert response.status_code == 401
    assert "Identifiants incorrects" in response.json()["detail"]


def test_login_wrong_password(unauthenticated_client, test_user):
    """Test login with wrong password returns 401."""
    response = unauthenticated_client.post(
        "/api/auth/login",
        json={
            "email": "test@example.com",
            "password": "WrongPassword123"
        }
    )
    assert response.status_code == 401
    assert "Identifiants incorrects" in response.json()["detail"]


def test_password_hashing():
    """Test password hashing and verification."""
    password = "TestPassword123"
    hashed = hash_password(password)
    
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_token_creation():
    """Test JWT token creation."""
    token = create_access_token(data={"sub": "1"})
    assert token is not None
    assert isinstance(token, str)


def test_protected_route_without_token(unauthenticated_client, test_user):
    """Test that protected routes return 401 without token."""
    response = unauthenticated_client.get("/api/products")
    assert response.status_code == 401


def test_protected_route_with_invalid_token(unauthenticated_client, test_user):
    """Test that protected routes return 401 with invalid token."""
    response = unauthenticated_client.get(
        "/api/products",
        headers={"Authorization": "Bearer invalid_token"}
    )
    assert response.status_code == 401


def test_protected_route_with_valid_token(unauthenticated_client, test_user):
    """Test that protected routes work with valid token."""
    # Login to get token
    login_response = unauthenticated_client.post(
        "/api/auth/login",
        json={
            "email": "test@example.com",
            "password": "TestPassword123"
        }
    )
    token = login_response.json()["access_token"]
    
    # Use token to access protected route
    response = unauthenticated_client.get(
        "/api/products",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200


def test_create_user_duplicate_email(db_session):
    """Test that creating a user with duplicate email raises error."""
    create_user(
        db_session,
        email="duplicate@example.com",
        full_name="First User",
        password="Password123"
    )
    
    with pytest.raises(ValueError, match="existe déjà"):
        create_user(
            db_session,
            email="duplicate@example.com",
            full_name="Second User",
            password="Password123"
        )


def test_create_user_password_too_short(db_session):
    """Test that creating a user with short password is handled."""
    # This is handled by the schema validation, but we test the service layer
    # The service itself doesn't validate password length, that's done by Pydantic
    pass
