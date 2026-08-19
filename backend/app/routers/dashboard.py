"""Dashboard endpoints - statistics and KPIs."""

from datetime import datetime, date
from decimal import Decimal
from typing import TYPE_CHECKING

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_

from app.database import get_db
from app.models.sale import Sale
from app.models.user import User
from app.utils.security import get_current_user

if TYPE_CHECKING:
    from app.models.payment import Payment


router = APIRouter()


class DashboardStatsResponse:
    """Dashboard statistics response."""
    
    def __init__(
        self,
        total_revenue: Decimal,
        today_revenue: Decimal,
        total_sales: int,
        today_sales: int,
        total_products: int,
        total_clients: int,
        total_paid: Decimal,
        total_remaining: Decimal,
        paid_sales_count: int,
        partially_paid_sales_count: int,
        unpaid_sales_count: int,
    ):
        self.total_revenue = total_revenue
        self.today_revenue = today_revenue
        self.total_sales = total_sales
        self.today_sales = today_sales
        self.total_products = total_products
        self.total_clients = total_clients
        self.total_paid = total_paid
        self.total_remaining = total_remaining
        self.paid_sales_count = paid_sales_count
        self.partially_paid_sales_count = partially_paid_sales_count
        self.unpaid_sales_count = unpaid_sales_count


@router.get("/stats")
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get dashboard statistics.
    
    Returns:
    - Total revenue (sum of all sales total_amount)
    - Today's revenue (sum of today's sales total_amount)
    - Total sales count
    - Today's sales count
    - Total products count
    - Total clients count
    - Total paid amount (sum of all payments)
    - Total remaining amount (total_revenue - total_paid)
    - Paid sales count
    - Partially paid sales count
    - Unpaid sales count
    """
    
    # Get today's date at midnight
    today_start = datetime.combine(date.today(), datetime.min.time())
    
    # Total revenue (sum of all sales total_amount)
    total_revenue_result = db.query(func.sum(Sale.total_amount)).scalar()
    total_revenue = total_revenue_result if total_revenue_result is not None else Decimal("0")
    
    # Today's revenue
    today_revenue_result = db.query(func.sum(Sale.total_amount)).filter(
        Sale.sale_date >= today_start
    ).scalar()
    today_revenue = today_revenue_result if today_revenue_result is not None else Decimal("0")
    
    # Total sales count
    total_sales = db.query(func.count(Sale.id)).scalar()
    
    # Today's sales count
    today_sales = db.query(func.count(Sale.id)).filter(
        Sale.sale_date >= today_start
    ).scalar()
    
    # Total products count
    from app.models.product import Product
    total_products = db.query(func.count(Product.id)).scalar()
    
    # Total clients count
    from app.models.client import Client
    total_clients = db.query(func.count(Client.id)).scalar()
    
    # Total paid amount (sum of all payments)
    from app.models.payment import Payment
    total_paid_result = db.query(func.sum(Payment.amount)).scalar()
    total_paid = total_paid_result if total_paid_result is not None else Decimal("0")
    
    # Total remaining amount
    total_remaining = total_revenue - total_paid
    
    # Sales by status
    from app.models.sale import SaleStatus
    paid_sales_count = db.query(func.count(Sale.id)).filter(
        Sale.status == SaleStatus.PAID
    ).scalar()
    
    partially_paid_sales_count = db.query(func.count(Sale.id)).filter(
        Sale.status == SaleStatus.PARTIALLY_PAID
    ).scalar()
    
    unpaid_sales_count = db.query(func.count(Sale.id)).filter(
        Sale.status == SaleStatus.UNPAID
    ).scalar()
    
    return {
        "total_revenue": str(total_revenue),
        "today_revenue": str(today_revenue),
        "total_sales": total_sales,
        "today_sales": today_sales,
        "total_products": total_products,
        "total_clients": total_clients,
        "total_paid": str(total_paid),
        "total_remaining": str(total_remaining),
        "paid_sales_count": paid_sales_count,
        "partially_paid_sales_count": partially_paid_sales_count,
        "unpaid_sales_count": unpaid_sales_count,
    }
