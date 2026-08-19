"""Client endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.client import ClientCreate, ClientResponse, ClientUpdate
from app.services.client_service import (
    ClientNotFoundError,
    create_client,
    delete_client,
    get_all_clients,
    get_client_by_id,
    update_client,
)
from app.utils.security import get_current_user

router = APIRouter()


@router.get("", response_model=list[ClientResponse])
def get_clients(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_all_clients(db)


@router.post("", response_model=ClientResponse, status_code=201)
def create_client_endpoint(
    client_data: ClientCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return create_client(db, client_data)


@router.get("/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return get_client_by_id(db, client_id)
    except ClientNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.put("/{client_id}", response_model=ClientResponse)
def update_client_endpoint(
    client_id: int,
    client_data: ClientUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return update_client(db, client_id, client_data)
    except ClientNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.delete("/{client_id}", status_code=204)
def delete_client_endpoint(
    client_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        delete_client(db, client_id)
    except ClientNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
