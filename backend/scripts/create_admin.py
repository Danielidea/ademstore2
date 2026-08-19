"""Script to create the first admin user for Adem$tore."""

import getpass
import sys
from pathlib import Path

# Add the parent directory to the path to import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models.user import User
import bcrypt


def hash_password(password: str) -> str:
    """Hash a password using bcrypt directly."""
    # Limit password to 72 bytes (bcrypt limitation)
    password_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    return hashed.decode('utf-8')


def main():
    """Create the first admin user interactively."""
    print("=== Création du premier utilisateur Adem$tore ===\n")
    
    email = input("Email: ").strip()
    if not email:
        print("Erreur: L'email est requis.")
        sys.exit(1)
    
    full_name = input("Nom complet: ").strip()
    if not full_name:
        print("Erreur: Le nom complet est requis.")
        sys.exit(1)
    
    password = getpass.getpass("Mot de passe: ")
    if not password:
        print("Erreur: Le mot de passe est requis.")
        sys.exit(1)
    
    password_confirm = getpass.getpass("Confirmer le mot de passe: ")
    if password != password_confirm:
        print("Erreur: Les mots de passe ne correspondent pas.")
        sys.exit(1)
    
    if len(password) < 8:
        print("Erreur: Le mot de passe doit contenir au moins 8 caractères.")
        sys.exit(1)
    
    if len(password) > 72:
        print("Erreur: Le mot de passe ne doit pas dépasser 72 caractères.")
        sys.exit(1)
    
    db = SessionLocal()
    try:
        # Check if user already exists
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            print(f"\n❌ Erreur: Un utilisateur avec cet email existe déjà.")
            sys.exit(1)
        
        # Create user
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
        
        print(f"\n✅ Utilisateur créé avec succès:")
        print(f"   ID: {user.id}")
        print(f"   Email: {user.email}")
        print(f"   Nom: {user.full_name}")
        print(f"   Actif: {user.is_active}")
    except Exception as e:
        db.rollback()
        print(f"\n❌ Erreur inattendue: {e}")
        sys.exit(1)
    finally:
        db.close()


if __name__ == "__main__":
    main()
