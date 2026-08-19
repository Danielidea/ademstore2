"""Sale endpoints."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.models.sale import Sale
from app.models.user import User
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.schemas.sale import SaleCreate, SaleItemCreate, SaleItemResponse, SaleItemUpdate, SaleResponse
from app.services.export_service import (
    export_payments_csv,
    export_payments_excel,
    export_sales_csv,
    export_sales_detailed_csv,
    export_sales_detailed_excel,
    export_sales_excel,
)
from app.services.invoice_service import generate_invoice_pdf
from app.services.payment_service import (
    create_payment,
    delete_payment,
    get_sale_payments,
)
from app.services.sale_service import (
    add_sale_item,
    create_sale,
    delete_sale_item,
    get_sale,
    get_sales,
    update_sale_item,
)
from app.utils.security import get_current_user

router = APIRouter()


@router.post("", response_model=SaleResponse, status_code=201)
def create_sale_endpoint(
    sale_data: SaleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new sale with items."""
    try:
        return create_sale(db, sale_data, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("", response_model=list[SaleResponse])
def get_sales_endpoint(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all sales with pagination."""
    return get_sales(db, skip=skip, limit=limit)


@router.get("/export/excel")
def export_sales_excel_endpoint(
    status: str | None = Query(None, description="Filter by sale status"),
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export sales to Excel format."""
    try:
        excel_buffer = export_sales_excel(
            db, 
            user_id=current_user.id,
            status=status,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"ventes-{datetime.now().strftime('%Y-%m-%d')}.xlsx"
        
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
def export_sales_csv_endpoint(
    status: str | None = Query(None, description="Filter by sale status"),
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export sales to CSV format."""
    try:
        csv_buffer = export_sales_csv(
            db,
            user_id=current_user.id,
            status=status,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"ventes-{datetime.now().strftime('%Y-%m-%d')}.csv"
        
        return Response(
            content=csv_buffer.getvalue(),
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate CSV export: {str(e)}")


@router.get("/export/excel/detailed")
def export_sales_detailed_excel_endpoint(
    status: str | None = Query(None, description="Filter by sale status"),
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export detailed sales (one row per item) to Excel format."""
    try:
        excel_buffer = export_sales_detailed_excel(
            db,
            user_id=current_user.id,
            status=status,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"ventes-detaillees-{datetime.now().strftime('%Y-%m-%d')}.xlsx"
        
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
        raise HTTPException(status_code=500, detail=f"Failed to generate detailed Excel export: {str(e)}")


@router.get("/export/csv/detailed")
def export_sales_detailed_csv_endpoint(
    status: str | None = Query(None, description="Filter by sale status"),
    date_from: str | None = Query(None, description="Filter by start date (ISO format)"),
    date_to: str | None = Query(None, description="Filter by end date (ISO format)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export detailed sales (one row per item) to CSV format."""
    try:
        csv_buffer = export_sales_detailed_csv(
            db,
            user_id=current_user.id,
            status=status,
            date_from=date_from,
            date_to=date_to
        )
        
        filename = f"ventes-detaillees-{datetime.now().strftime('%Y-%m-%d')}.csv"
        
        return Response(
            content=csv_buffer.getvalue(),
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate detailed CSV export: {str(e)}")


@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale_endpoint(
    sale_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific sale by ID."""
    sale = get_sale(db, sale_id, user_id=current_user.id)
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale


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


@router.delete("/{sale_id}/payments/{payment_id}", status_code=204)
def delete_payment_endpoint(
    sale_id: int,
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a payment from a sale."""
    try:
        delete_payment(db, payment_id, user_id=current_user.id, sale_id=sale_id)
    except ValueError as e:
        raise HTTPException(status_code=403, detail=str(e))
    return None


@router.get("/{sale_id}/invoice")
def get_invoice_endpoint(
    sale_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate and download PDF invoice for a sale."""
    try:
        sale = db.query(Sale).options(
            joinedload(Sale.client),
            selectinload(Sale.items),
            selectinload(Sale.payments)
        ).filter(Sale.id == sale_id).first()
        
        if not sale:
            raise HTTPException(status_code=404, detail="Sale not found")
        
        pdf_buffer = generate_invoice_pdf(db, sale)
        
        return Response(
            content=pdf_buffer.getvalue(),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=facture-{sale.invoice_number}.pdf"
            }
        )
    except ImportError as e:
        raise HTTPException(status_code=500, detail=f"PDF generation library not installed: {str(e)}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to generate invoice: {str(e)}")


@router.post("/{sale_id}/items", response_model=SaleItemResponse, status_code=201)
def add_sale_item_endpoint(
    sale_id: int,
    item_data: SaleItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a new item to an existing sale."""
    try:
        return add_sale_item(db, sale_id, item_data, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{sale_id}/items/{item_id}", response_model=SaleItemResponse)
def update_sale_item_endpoint(
    sale_id: int,
    item_id: int,
    item_data: SaleItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing sale item."""
    try:
        return update_sale_item(db, sale_id, item_id, item_data, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{sale_id}/items/{item_id}", status_code=204)
def delete_sale_item_endpoint(
    sale_id: int,
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a sale item."""
    try:
        delete_sale_item(db, sale_id, item_id, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return None
