"""Payment endpoints."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.services.export_service import export_payments_csv, export_payments_excel
from app.services.payment_service import (
    create_payment,
    delete_payment,
    get_payment,
    get_sale_payments,
)
from app.utils.security import get_current_user

router = APIRouter()


@router.post("/{sale_id}/payments", response_model=PaymentResponse, status_code=201)
def add_payment_endpoint(
    sale_id: int,
    payment_data: PaymentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a payment to a sale."""
    # Ensure sale_id in URL matches sale_id in body
    payment_data.sale_id = sale_id
    
    try:
        return create_payment(db, payment_data, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{sale_id}/payments", response_model=list[PaymentResponse])
def get_sale_payments_endpoint(
    sale_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all payments for a sale."""
    return get_sale_payments(db, sale_id, user_id=current_user.id)


@router.delete("/{payment_id}", status_code=204)
def delete_payment_endpoint(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a payment."""
    try:
        delete_payment(db, payment_id, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return None


@router.get("/export/excel")
def export_payments_excel_endpoint(
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export payments to Excel format."""
    try:
        excel_buffer = export_payments_excel(
            db,
            user_id=current_user.id,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"paiements-{datetime.now().strftime('%Y-%m-%d')}.xlsx"
        
        return Response(
            content=excel_buffer.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except ImportError as e:
        raise HTTPException(status_code=500, detail="Excel generation library not installed")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate Excel export: {str(e)}")


@router.get("/export/csv")
def export_payments_csv_endpoint(
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export payments to CSV format."""
    try:
        csv_buffer = export_payments_csv(
            db,
            user_id=current_user.id,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"paiements-{datetime.now().strftime('%Y-%m-%d')}.csv"
        
        return Response(
            content=csv_buffer.getvalue(),
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate CSV export: {str(e)}")
