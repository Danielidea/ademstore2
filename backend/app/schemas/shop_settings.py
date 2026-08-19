"""Shop settings schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ShopSettingsBase(BaseModel):
    shop_name: str = Field(default="Ma Boutique", max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    address: str | None = Field(default=None, max_length=500)
    email: str | None = Field(default=None, max_length=255)


class ShopSettingsCreate(ShopSettingsBase):
    pass


class ShopSettingsUpdate(ShopSettingsBase):
    pass


class ShopSettingsResponse(ShopSettingsBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None
    created_at: datetime
    updated_at: datetime
