"""Product schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class ProductBase(BaseModel):
    reference: str = Field(min_length=1, max_length=100)
    name: str = Field(min_length=1, max_length=255)
    image_url: str | None = Field(default=None, max_length=500)
    normal_price: Decimal = Field(gt=0, decimal_places=2, max_digits=12)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    reference: str | None = Field(default=None, min_length=1, max_length=100)
    name: str | None = Field(default=None, min_length=1, max_length=255)
    image_url: str | None = Field(default=None, max_length=500)
    normal_price: Decimal | None = Field(default=None, gt=0, decimal_places=2, max_digits=12)


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    name: str
    image_url: str | None
    normal_price: Decimal
    created_at: datetime
    updated_at: datetime
