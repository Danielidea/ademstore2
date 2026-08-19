"""Export service for Excel and CSV generation."""

from datetime import datetime
from decimal import Decimal
from io import BytesIO, StringIO
from typing import Any

from sqlalchemy.orm import Session

from app.models.sale import Sale
from app.models.payment import Payment


def export_sales_excel(
    db: Session, 
    user_id: int | None = None,
    status: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> BytesIO:
    """
    Export sales to Excel format.
    
    Columns: ID, N° Vente, Date, Client, Téléphone, Total, Payé, Reste, Statut
    """
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, Alignment
    except ImportError:
        raise ImportError("openpyxl is required for Excel export. Install it with: pip install openpyxl")
    
    # Build query with filters
    query = db.query(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if status:
        query = query.filter(Sale.status == status)
    
    if date_from:
        query = query.filter(Sale.sale_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Sale.sale_date <= datetime.fromisoformat(date_to))
    
    sales = query.order_by(Sale.sale_date.desc()).all()
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    ws.title = "Ventes"
    
    # Headers
    headers = ["ID", "N° Vente", "Date", "Client", "Téléphone", "Total", "Payé", "Reste", "Statut"]
    ws.append(headers)
    
    # Style headers
    for cell in ws[1]:
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal='center')
    
    # Data rows
    for sale in sales:
        client_name = sale.client.name if sale.client else "Client comptoir"
        client_phone = sale.client.phone if sale.client and sale.client.phone else ""
        total = float(sale.total_amount)
        paid = float(sale.amount_paid)
        remaining = total - paid
        
        ws.append([
            sale.id,
            sale.invoice_number,
            sale.sale_date.strftime('%d/%m/%Y'),
            client_name,
            client_phone,
            total,
            paid,
            remaining,
            sale.status.value
        ])
    
    # Auto-adjust column widths
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            try:
                if len(str(cell.value)) > max_length:
                    max_length = len(str(cell.value))
            except:
                pass
        adjusted_width = min(max_length + 2, 50)
        ws.column_dimensions[column_letter].width = adjusted_width
    
    # Save to buffer
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return buffer


def export_sales_csv(
    db: Session,
    user_id: int | None = None,
    status: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> StringIO:
    """
    Export sales to CSV format.
    
    Columns: ID, N° Vente, Date, Client, Téléphone, Total, Payé, Reste, Statut
    """
    import csv
    
    # Build query with filters
    query = db.query(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if status:
        query = query.filter(Sale.status == status)
    
    if date_from:
        query = query.filter(Sale.sale_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Sale.sale_date <= datetime.fromisoformat(date_to))
    
    sales = query.order_by(Sale.sale_date.desc()).all()
    
    # Create CSV buffer
    output = StringIO()
    writer = csv.writer(output)
    
    # Headers
    headers = ["ID", "N° Vente", "Date", "Client", "Téléphone", "Total", "Payé", "Reste", "Statut"]
    writer.writerow(headers)
    
    # Data rows
    for sale in sales:
        client_name = sale.client.name if sale.client else "Client comptoir"
        client_phone = sale.client.phone if sale.client and sale.client.phone else ""
        total = float(sale.total_amount)
        paid = float(sale.amount_paid)
        remaining = total - paid
        
        writer.writerow([
            sale.id,
            sale.invoice_number,
            sale.sale_date.strftime('%d/%m/%Y'),
            client_name,
            client_phone,
            total,
            paid,
            remaining,
            sale.status.value
        ])
    
    output.seek(0)
    return output


def export_sales_detailed_excel(
    db: Session,
    user_id: int | None = None,
    status: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> BytesIO:
    """
    Export detailed sales (one row per item) to Excel format.
    
    Columns: N° Vente, Date, Client, Téléphone, Référence produit, Nom produit, Quantité, Prix unitaire, Total ligne
    """
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, Alignment
    except ImportError:
        raise ImportError("openpyxl is required for Excel export. Install it with: pip install openpyxl")
    
    # Build query with filters
    query = db.query(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if status:
        query = query.filter(Sale.status == status)
    
    if date_from:
        query = query.filter(Sale.sale_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Sale.sale_date <= datetime.fromisoformat(date_to))
    
    sales = query.order_by(Sale.sale_date.desc()).all()
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    ws.title = "Articles vendus"
    
    # Headers
    headers = ["N° Vente", "Date", "Client", "Téléphone", "Référence produit", "Nom produit", "Quantité", "Prix unitaire", "Total ligne"]
    ws.append(headers)
    
    # Style headers
    for cell in ws[1]:
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal='center')
    
    # Data rows (one per item)
    for sale in sales:
        client_name = sale.client.name if sale.client else "Client comptoir"
        client_phone = sale.client.phone if sale.client and sale.client.phone else ""
        
        for item in sale.items:
            ws.append([
                sale.invoice_number,
                sale.sale_date.strftime('%d/%m/%Y'),
                client_name,
                client_phone,
                item.product_reference or "",
                item.product_name,
                item.quantity,
                float(item.unit_price),
                float(item.line_total)
            ])
    
    # Auto-adjust column widths
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            try:
                if len(str(cell.value)) > max_length:
                    max_length = len(str(cell.value))
            except:
                pass
        adjusted_width = min(max_length + 2, 50)
        ws.column_dimensions[column_letter].width = adjusted_width
    
    # Save to buffer
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return buffer


def export_sales_detailed_csv(
    db: Session,
    user_id: int | None = None,
    status: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> StringIO:
    """
    Export detailed sales (one row per item) to CSV format.
    
    Columns: N° Vente, Date, Client, Téléphone, Référence produit, Nom produit, Quantité, Prix unitaire, Total ligne
    """
    import csv
    
    # Build query with filters
    query = db.query(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if status:
        query = query.filter(Sale.status == status)
    
    if date_from:
        query = query.filter(Sale.sale_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Sale.sale_date <= datetime.fromisoformat(date_to))
    
    sales = query.order_by(Sale.sale_date.desc()).all()
    
    # Create CSV buffer
    output = StringIO()
    writer = csv.writer(output)
    
    # Headers
    headers = ["N° Vente", "Date", "Client", "Téléphone", "Référence produit", "Nom produit", "Quantité", "Prix unitaire", "Total ligne"]
    writer.writerow(headers)
    
    # Data rows (one per item)
    for sale in sales:
        client_name = sale.client.name if sale.client else "Client comptoir"
        client_phone = sale.client.phone if sale.client and sale.client.phone else ""
        
        for item in sale.items:
            writer.writerow([
                sale.invoice_number,
                sale.sale_date.strftime('%d/%m/%Y'),
                client_name,
                client_phone,
                item.product_reference or "",
                item.product_name,
                item.quantity,
                float(item.unit_price),
                float(item.line_total)
            ])
    
    output.seek(0)
    return output


def export_payments_excel(
    db: Session,
    user_id: int | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> BytesIO:
    """
    Export payments to Excel format.
    
    Columns: ID paiement, N° vente, Date, Client, Montant, Moyen de paiement
    """
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, Alignment
    except ImportError:
        raise ImportError("openpyxl is required for Excel export. Install it with: pip install openpyxl")
    
    # Build query with filters
    query = db.query(Payment).join(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if date_from:
        query = query.filter(Payment.payment_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Payment.payment_date <= datetime.fromisoformat(date_to))
    
    payments = query.order_by(Payment.payment_date.desc()).all()
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    ws.title = "Paiements"
    
    # Headers
    headers = ["ID paiement", "N° vente", "Date", "Client", "Montant", "Moyen de paiement"]
    ws.append(headers)
    
    # Style headers
    for cell in ws[1]:
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal='center')
    
    # Data rows
    for payment in payments:
        sale = payment.sale
        client_name = sale.client.name if sale.client else "Client comptoir"
        
        ws.append([
            payment.id,
            sale.invoice_number,
            payment.payment_date.strftime('%d/%m/%Y'),
            client_name,
            float(payment.amount),
            _get_payment_method_label(payment.payment_method.value)
        ])
    
    # Auto-adjust column widths
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            try:
                if len(str(cell.value)) > max_length:
                    max_length = len(str(cell.value))
            except:
                pass
        adjusted_width = min(max_length + 2, 50)
        ws.column_dimensions[column_letter].width = adjusted_width
    
    # Save to buffer
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return buffer


def export_payments_csv(
    db: Session,
    user_id: int | None = None,
    date_from: str | None = None,
    date_to: str | None = None
) -> StringIO:
    """
    Export payments to CSV format.
    
    Columns: ID paiement, N° vente, Date, Client, Montant, Moyen de paiement
    """
    import csv
    
    # Build query with filters
    query = db.query(Payment).join(Sale)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    if date_from:
        query = query.filter(Payment.payment_date >= datetime.fromisoformat(date_from))
    
    if date_to:
        query = query.filter(Payment.payment_date <= datetime.fromisoformat(date_to))
    
    payments = query.order_by(Payment.payment_date.desc()).all()
    
    # Create CSV buffer
    output = StringIO()
    writer = csv.writer(output)
    
    # Headers
    headers = ["ID paiement", "N° vente", "Date", "Client", "Montant", "Moyen de paiement"]
    writer.writerow(headers)
    
    # Data rows
    for payment in payments:
        sale = payment.sale
        client_name = sale.client.name if sale.client else "Client comptoir"
        
        writer.writerow([
            payment.id,
            sale.invoice_number,
            payment.payment_date.strftime('%d/%m/%Y'),
            client_name,
            float(payment.amount),
            _get_payment_method_label(payment.payment_method.value)
        ])
    
    output.seek(0)
    return output


def _get_payment_method_label(method: str) -> str:
    """Get French label for payment method."""
    method_labels = {
        "cash": "Espèces",
        "mobile_money": "Mobile Money",
        "card": "Carte",
        "bank_transfer": "Virement",
        "other": "Autre"
    }
    return method_labels.get(method, method)
