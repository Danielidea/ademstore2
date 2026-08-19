"""Client service - business logic for client operations."""

from typing import Optional

from sqlalchemy.orm import Session

from app.models.client import Client
from app.schemas.client import ClientCreate, ClientUpdate


class ClientNotFoundError(Exception):
    """Raised when a client is not found."""


def get_all_clients(db: Session) -> list[Client]:
    """Get all clients."""
    return db.query(Client).order_by(Client.id).all()


def get_client_by_id(db: Session, client_id: int) -> Client:
    """Get a client by ID."""
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise ClientNotFoundError(f"Client with id {client_id} not found")
    return client


def create_client(db: Session, client_data: ClientCreate) -> Client:
    """Create a new client."""
    client = Client(
        name=client_data.name,
        phone=client_data.phone,
    )
    db.add(client)
    db.commit()
    db.refresh(client)
    return client


def update_client(db: Session, client_id: int, client_data: ClientUpdate) -> Client:
    """Update a client."""
    client = get_client_by_id(db, client_id)
    
    # Update fields
    update_data = client_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(client, field, value)
    
    db.commit()
    db.refresh(client)
    return client


def delete_client(db: Session, client_id: int) -> None:
    """Delete a client if it has no sales history."""
    client = get_client_by_id(db, client_id)
    
    # Check if client has sales - if so, set client_id to NULL in sales
    if client.sales:
        for sale in client.sales:
            sale.client_id = None
        db.commit()
    
    db.delete(client)
    db.commit()
