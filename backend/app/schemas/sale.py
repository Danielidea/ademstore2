"""Sale and sale item schemas."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.models.sale import SaleStatus


class SaleItemCreate(BaseModel):
    """Simplified sale item creation - backend calculates line_total and snapshots product data."""
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)
    unit_price: Decimal = Field(ge=0)


class SaleItemUpdate(BaseModel):
    """Update an existing sale item."""
    quantity: int = Field(gt=0)
    unit_price: Decimal = Field(ge=0)


class SaleItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sale_id: int
    product_id: int | None
    product_name: str
    product_reference: str | None
    unit_price: Decimal
    quantity: int
    discount_amount: Decimal
    line_total: Decimal
    created_at: datetime


class SaleCreate(BaseModel):
    """Simplified sale creation - backend generates invoice_number and calculates totals."""
    client_id: int | None = None
    items: list[SaleItemCreate] = Field(min_length=1)


class SaleUpdate(BaseModel):
    client_id: int | None = None
    status: SaleStatus | None = None
    discount_amount: Decimal | None = Field(default=None, ge=0)
    tax_rate: Decimal | None = Field(default=None, ge=0)
    notes: str | None = None


class SaleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    client_id: int | None
    user_id: int | None
    invoice_number: str
    status: SaleStatus
    subtotal: Decimal
    discount_amount: Decimal
    tax_rate: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    amount_paid: Decimal
    notes: str | None
    sale_date: datetime
    items: list[SaleItemResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
    
    @computed_field
    @property
    def remaining_amount(self) -> Decimal:
        """Calculate remaining amount to be paid."""
        return self.total_amount - self.amount_paid
