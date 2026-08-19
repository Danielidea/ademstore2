"""Payment business logic — payment creation, deletion, and sale status recalculation."""

from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy.orm import Session

from app.models.payment import Payment
from app.models.sale import Sale, SaleStatus
from app.schemas.payment import PaymentCreate

if TYPE_CHECKING:
    from app.models.user import User


def create_payment(db: Session, payment_data: PaymentCreate, user_id: int | None = None) -> Payment:
    """
    Create a payment and update sale status.
    
    Validates:
    - Sale exists
    - User has access to the sale (if user_id provided)
    - Payment amount > 0
    - Payment amount <= remaining amount
    
    Updates:
    - paid_amount
    - remaining_amount (calculated)
    - status (based on payment progress)
    """
    # Get sale
    sale = db.query(Sale).filter(Sale.id == payment_data.sale_id).first()
    if not sale:
        raise ValueError(f"Sale with id {payment_data.sale_id} does not exist")
    
    # Check user access (if user_id provided)
    if user_id is not None and sale.user_id != user_id:
        raise ValueError("You do not have access to this sale")
    
    # Calculate remaining amount
    remaining_amount = get_remaining_amount(sale)
    
    # Validate payment amount
    if payment_data.amount <= 0:
        raise ValueError("Payment amount must be greater than 0")
    
    if payment_data.amount > remaining_amount:
        raise ValueError(f"Payment amount ({payment_data.amount}) cannot exceed remaining amount ({remaining_amount})")
    
    # Create payment
    payment = Payment(
        sale_id=payment_data.sale_id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        payment_date=payment_data.payment_date,
        reference=payment_data.reference,
        notes=payment_data.notes,
    )
    
    db.add(payment)
    
    # Update sale
    sale.amount_paid += payment_data.amount
    
    # Recalculate status
    update_sale_status(db, sale)
    
    db.commit()
    db.refresh(payment)
    
    return payment


def get_payment(db: Session, payment_id: int) -> Payment | None:
    """Get a payment by ID."""
    return db.query(Payment).filter(Payment.id == payment_id).first()


def get_sale_payments(db: Session, sale_id: int, user_id: int | None = None) -> list[Payment]:
    """Get all payments for a sale. Optionally check user access."""
    query = db.query(Payment).filter(Payment.sale_id == sale_id)
    
    if user_id is not None:
        # Join with sale to check user access
        query = query.join(Sale).filter(Sale.user_id == user_id)
    
    return query.order_by(Payment.payment_date.desc()).all()


def delete_payment(db: Session, payment_id: int, user_id: int | None = None, sale_id: int | None = None) -> None:
    """
    Delete a payment and update sale status.
    
    Validates:
    - Payment exists
    - Payment belongs to the specified sale (if sale_id provided)
    - User has access to the sale (if user_id provided)
    
    Updates:
    - paid_amount
    - remaining_amount (calculated)
    - status (based on payment progress)
    """
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise ValueError(f"Payment with id {payment_id} does not exist")
    
    # Check payment belongs to specified sale (if sale_id provided)
    if sale_id is not None and payment.sale_id != sale_id:
        raise ValueError(f"Payment with id {payment_id} does not belong to sale {sale_id}")
    
    sale = payment.sale
    
    # Check user access (if user_id provided)
    if user_id is not None and sale.user_id != user_id:
        raise ValueError("You do not have access to this payment")
    
    # Update sale amount_paid
    sale.amount_paid -= payment.amount
    
    # Delete payment
    db.delete(payment)
    
    # Recalculate status
    update_sale_status(db, sale)
    
    db.commit()


def update_sale_status(db: Session, sale: Sale) -> None:
    """
    Update sale status based on payment progress.
    
    Rules:
    - If paid_amount = 0: UNPAID
    - If paid_amount > 0 and paid_amount < total_amount: PARTIALLY_PAID
    - If paid_amount >= total_amount: PAID
    """
    if sale.amount_paid == 0:
        sale.status = SaleStatus.UNPAID
    elif sale.amount_paid < sale.total_amount:
        sale.status = SaleStatus.PARTIALLY_PAID
    else:
        sale.status = SaleStatus.PAID


def get_remaining_amount(sale: Sale) -> Decimal:
    """Calculate remaining amount for a sale."""
    remaining = sale.total_amount - sale.amount_paid
    return max(remaining, Decimal("0"))
