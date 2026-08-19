"""Authentication service — business logic for authentication."""

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import LoginRequest, Token, UserResponse
from app.utils.security import create_access_token, verify_password


class InvalidCredentialsError(Exception):
    """Raised when login credentials are invalid."""
    pass


def authenticate_user(db: Session, login_data: LoginRequest) -> Token:
    """
    Authenticate a user with email and password.
    
    Returns a JWT token if authentication succeeds.
    Raises InvalidCredentialsError if authentication fails.
    """
    user = db.query(User).filter(User.email == login_data.email).first()
    
    if user is None:
        raise InvalidCredentialsError("Identifiants incorrects.")
    
    if not verify_password(login_data.password, user.hashed_password):
        raise InvalidCredentialsError("Identifiants incorrects.")
    
    if not user.is_active:
        raise InvalidCredentialsError("Identifiants incorrects.")
    
    access_token = create_access_token(data={"sub": str(user.id)})
    user_response = UserResponse.model_validate(user)
    return Token(access_token=access_token, token_type="bearer", user=user_response)


def create_user(db: Session, email: str, full_name: str, password: str) -> User:
    """
    Create a new user with hashed password.
    
    Raises ValueError if email already exists.
    """
    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user:
        raise ValueError("Un utilisateur avec cet email existe déjà.")
    
    from app.utils.security import hash_password
    hashed_password = hash_password(password)
    
    user = User(
        email=email,
        full_name=full_name,
        hashed_password=hashed_password,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
