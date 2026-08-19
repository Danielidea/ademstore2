"""Shop settings business logic."""

from sqlalchemy.orm import Session

from app.models.shop_settings import ShopSettings
from app.schemas.shop_settings import ShopSettingsCreate, ShopSettingsUpdate


def get_shop_settings(db: Session, user_id: int | None = None) -> ShopSettings:
    """Get shop settings for a user, or return default settings if none exist."""
    query = db.query(ShopSettings)
    
    if user_id is not None:
        query = query.filter(ShopSettings.user_id == user_id)
    
    settings = query.first()
    
    if not settings:
        # Create default settings if none exist
        settings = ShopSettings(
            shop_name="Ma Boutique",
            phone=None,
            address=None,
            email=None,
            user_id=user_id,
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return settings


def create_or_update_shop_settings(
    db: Session, 
    settings_data: ShopSettingsCreate | ShopSettingsUpdate, 
    user_id: int | None = None
) -> ShopSettings:
    """Create or update shop settings for a user."""
    existing = db.query(ShopSettings).filter(ShopSettings.user_id == user_id).first() if user_id else None
    
    if existing:
        # Update existing settings
        for field, value in settings_data.model_dump(exclude_unset=True).items():
            setattr(existing, field, value)
        db.commit()
        db.refresh(existing)
        return existing
    else:
        # Create new settings
        new_settings = ShopSettings(
            user_id=user_id,
            **settings_data.model_dump()
        )
        db.add(new_settings)
        db.commit()
        db.refresh(new_settings)
        return new_settings
