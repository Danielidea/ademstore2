"""Shop settings endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.shop_settings import ShopSettingsResponse, ShopSettingsUpdate
from app.services.shop_settings_service import (
    create_or_update_shop_settings,
    get_shop_settings,
)
from app.utils.security import get_current_user

router = APIRouter()


@router.get("", response_model=ShopSettingsResponse)
def get_current_shop_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get shop settings used for invoices."""
    return get_shop_settings(db, user_id=current_user.id)


@router.put("", response_model=ShopSettingsResponse)
def update_current_shop_settings(
    settings_data: ShopSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update shop settings used for invoices."""
    return create_or_update_shop_settings(db, settings_data, user_id=current_user.id)
