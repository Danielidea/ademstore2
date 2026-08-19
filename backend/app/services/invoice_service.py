"""PDF invoice generation service."""

from decimal import Decimal
from io import BytesIO

from sqlalchemy.orm import Session

from app.models.sale import Sale
from app.models.shop_settings import ShopSettings
from app.services.shop_settings_service import get_shop_settings


def generate_invoice_pdf(db: Session, sale: Sale) -> BytesIO:
    """
    Generate a PDF invoice for a sale.
    
    Includes:
    - Shop information (name, phone, address, email)
    - Invoice number and date
    - Client information
    - Sale items with historical prices
    - Financial summary (total, paid, remaining, status)
    - Payment history
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import cm
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.enums import TA_RIGHT, TA_LEFT
    except ImportError as e:
        raise ImportError(f"reportlab is required for PDF generation. Install it with: pip install reportlab. Error: {str(e)}")
    
    # Get shop settings with fallback to defaults
    try:
        shop_settings = get_shop_settings(db, user_id=sale.user_id)
    except Exception as e:
        # Use default settings if shop settings fail
        import warnings
        warnings.warn(f"Failed to get shop settings, using defaults: {str(e)}")
        shop_settings = type('ShopSettings', (), {
            'shop_name': 'Ma Boutique',
            'phone': None,
            'address': None,
            'email': None
        })()
    
    # Create PDF buffer
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm)
    
    try:
        # Styles
        styles = getSampleStyleSheet()
        title_style = styles['Heading1']
        normal_style = styles['Normal']
        bold_style = styles['Heading4']
        
        # Build story
        story = []
        
        # Shop header
        story.append(Paragraph(f"<b>{shop_settings.shop_name}</b>", bold_style))
        if shop_settings.phone:
            story.append(Paragraph(f"Tél: {shop_settings.phone}", normal_style))
        if shop_settings.address:
            story.append(Paragraph(f"Adresse: {shop_settings.address}", normal_style))
        if shop_settings.email:
            story.append(Paragraph(f"Email: {shop_settings.email}", normal_style))
        
        story.append(Spacer(1, 1*cm))
        
        # Invoice header
        story.append(Paragraph(f"<b>Facture N° : {sale.invoice_number}</b>", title_style))
        if sale.sale_date:
            story.append(Paragraph(f"Date : {sale.sale_date.strftime('%d/%m/%Y')}", normal_style))
        else:
            story.append(Paragraph(f"Date : {sale.created_at.strftime('%d/%m/%Y')}", normal_style))
        
        story.append(Spacer(1, 1*cm))
        
        # Client information
        if sale.client:
            story.append(Paragraph("<b>Client</b>", bold_style))
            story.append(Paragraph(f"Nom : {sale.client.name}", normal_style))
            if sale.client.phone:
                story.append(Paragraph(f"Téléphone : {sale.client.phone}", normal_style))
        else:
            story.append(Paragraph("<b>Client</b>", bold_style))
            story.append(Paragraph("Client comptoir", normal_style))
        
        story.append(Spacer(1, 1*cm))
        
        # Items table
        story.append(Paragraph("<b>Articles</b>", bold_style))
        
        # Table data
        table_data = [
            ["Référence", "Produit", "Quantité", "Prix unitaire", "Total"]
        ]
        
        for item in sale.items:
            table_data.append([
                item.product_reference or "-",
                item.product_name,
                str(item.quantity),
                f"{float(item.unit_price):.2f} F",
                f"{float(item.line_total):.2f} F"
            ])
        
        # Create table
        table = Table(table_data, colWidths=[3*cm, 5*cm, 2*cm, 3*cm, 3*cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), '#E0E0E0'),
            ('TEXTCOLOR', (0, 0), (-1, 0), '#000000'),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), '#FFFFFF'),
            ('GRID', (0, 0), (-1, -1), 1, '#E0E0E0'),
        ]))
        
        story.append(table)
        story.append(Spacer(1, 1*cm))
        
        # Financial summary
        story.append(Paragraph("<b>Résumé financier</b>", bold_style))
        
        total = float(sale.total_amount)
        paid = float(sale.amount_paid)
        remaining = total - paid
        
        financial_data = [
            ["Total :", f"{total:.2f} F"],
            ["Total payé :", f"{paid:.2f} F"],
            ["Reste à payer :", f"{remaining:.2f} F"],
            ["Statut :", _get_status_label(sale.status)]
        ]
        
        financial_table = Table(financial_data, colWidths=[5*cm, 5*cm])
        financial_table.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
        ]))
        
        story.append(financial_table)
        
        # Payment history if exists
        if sale.payments:
            story.append(Spacer(1, 0.5*cm))
            story.append(Paragraph("<b>Paiements</b>", bold_style))
            
            payment_data = [["Date", "Montant", "Moyen de paiement"]]
            for payment in sale.payments:
                try:
                    payment_method_str = payment.payment_method.value if hasattr(payment.payment_method, 'value') else str(payment.payment_method)
                except Exception:
                    payment_method_str = str(payment.payment_method) if payment.payment_method else "Inconnu"
                
                payment_data.append([
                    payment.payment_date.strftime('%d/%m/%Y'),
                    f"{float(payment.amount):.2f} F",
                    _get_payment_method_label(payment_method_str)
                ])
            
            payment_table = Table(payment_data, colWidths=[3*cm, 3*cm, 5*cm])
            payment_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), '#E0E0E0'),
                ('TEXTCOLOR', (0, 0), (-1, 0), '#000000'),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), '#FFFFFF'),
                ('GRID', (0, 0), (-1, -1), 1, '#E0E0E0'),
            ]))
            
            story.append(payment_table)
        
        # Build PDF
        doc.build(story)
        buffer.seek(0)
        
        return buffer
    except Exception as e:
        raise ValueError(f"Failed to generate PDF invoice: {str(e)}")


def _get_status_label(status: str) -> str:
    """Get French label for sale status."""
    try:
        status_str = str(status).lower() if status else "unknown"
    except Exception:
        status_str = "unknown"
    
    status_labels = {
        "unpaid": "Non payé",
        "partially_paid": "Partiellement payé",
        "paid": "Payé",
        "cancelled": "Annulé"
    }
    return status_labels.get(status_str, status_str)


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
