"""Payment schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.payment import PaymentMethod


class PaymentBase(BaseModel):
    sale_id: int
    amount: Decimal = Field(gt=0)
    payment_method: PaymentMethod
    payment_date: datetime | None = None
    reference: str | None = Field(default=None, max_length=100)
    notes: str | None = None


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    amount: Decimal | None = Field(default=None, gt=0)
    payment_method: PaymentMethod | None = None
    payment_date: datetime | None = None
    reference: str | None = Field(default=None, max_length=100)
    notes: str | None = None


class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
