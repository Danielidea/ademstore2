"""Export functionality tests."""

from decimal import Decimal
from io import BytesIO

import pytest
from sqlalchemy.orm import Session

from app.models.payment import Payment, PaymentMethod
from app.models.sale import Sale, SaleStatus
from app.models.product import Product
from app.models.client import Client
from app.models.user import User
from app.services.export_service import (
    export_sales_excel,
    export_sales_csv,
    export_sales_detailed_excel,
    export_sales_detailed_csv,
    export_payments_excel,
    export_payments_csv,
)


@pytest.fixture
def test_user(db_session: Session):
    """Create a test user."""
    user = User(
        email="test@example.com",
        full_name="Test User",
        hashed_password="hashed_password",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_client(db_session: Session):
    """Create a test client."""
    client = Client(
        name="Test Client",
        phone="1234567890",
    )
    db_session.add(client)
    db_session.commit()
    db_session.refresh(client)
    return client


@pytest.fixture
def test_product(db_session: Session):
    """Create a test product."""
    product = Product(
        reference="PROD001",
        name="Test Product",
        normal_price=Decimal("100.00"),
    )
    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)
    return product


@pytest.fixture
def test_sales(db_session: Session, test_user: User, test_client: Client, test_product: Product):
    """Create multiple test sales with different statuses."""
    from app.models.sale_item import SaleItem
    from app.services.sale_service import generate_invoice_number
    
    sales = []
    
    # Create 3 sales with different statuses
    for i, status in enumerate([SaleStatus.UNPAID, SaleStatus.PARTIALLY_PAID, SaleStatus.PAID]):
        invoice_number = generate_invoice_number(db_session)
        
        sale = Sale(
            client_id=test_client.id,
            user_id=test_user.id,
            invoice_number=invoice_number,
            status=status,
            subtotal=Decimal("100.00"),
            discount_amount=Decimal("0"),
            tax_rate=Decimal("0"),
            tax_amount=Decimal("0"),
            total_amount=Decimal("100.00"),
            amount_paid=Decimal("0") if status == SaleStatus.UNPAID else (Decimal("50.00") if status == SaleStatus.PARTIALLY_PAID else Decimal("100.00")),
        )
        db_session.add(sale)
        db_session.flush()
        
        sale_item = SaleItem(
            sale_id=sale.id,
            product_id=test_product.id,
            product_name=test_product.name,
            product_reference=test_product.reference,
            unit_price=Decimal("100.00"),
            quantity=1,
            discount_amount=Decimal("0"),
            line_total=Decimal("100.00"),
        )
        db_session.add(sale_item)
        
        # Add payments for partially paid and paid sales
        if status == SaleStatus.PARTIALLY_PAID:
            payment = Payment(
                sale_id=sale.id,
                amount=Decimal("50.00"),
                payment_method=PaymentMethod.CASH,
            )
            db_session.add(payment)
        elif status == SaleStatus.PAID:
            payment1 = Payment(
                sale_id=sale.id,
                amount=Decimal("50.00"),
                payment_method=PaymentMethod.CASH,
            )
            payment2 = Payment(
                sale_id=sale.id,
                amount=Decimal("50.00"),
                payment_method=PaymentMethod.MOBILE_MONEY,
            )
            db_session.add(payment1)
            db_session.add(payment2)
        
        db_session.commit()
        db_session.refresh(sale)
        sales.append(sale)
    
    return sales


def test_export_sales_excel_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful Excel export of sales."""
    try:
        excel_buffer = export_sales_excel(db_session, user_id=test_user.id)
        
        assert isinstance(excel_buffer, BytesIO)
        assert excel_buffer.getbuffer().nbytes > 0
        
        # Verify it's a valid Excel file by checking with openpyxl
        from openpyxl import load_workbook
        excel_buffer.seek(0)
        wb = load_workbook(excel_buffer)
        
        assert "Ventes" in wb.sheetnames
        ws = wb["Ventes"]
        
        # Check headers
        headers = [cell.value for cell in ws[1]]
        expected_headers = ["ID", "N° Vente", "Date", "Client", "Téléphone", "Total", "Payé", "Reste", "Statut"]
        assert headers == expected_headers
        
        # Check data rows (should have 3 sales)
        assert ws.max_row == 4  # 1 header + 3 data rows
        
    except ImportError:
        pytest.skip("openpyxl not installed")


def test_export_sales_csv_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful CSV export of sales."""
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id)
    
    assert csv_buffer is not None
    csv_content = csv_buffer.getvalue()
    
    # Check headers
    lines = csv_content.strip().split('\n')
    headers = lines[0].split(',')
    expected_headers = ["ID", "N° Vente", "Date", "Client", "Téléphone", "Total", "Payé", "Reste", "Statut"]
    assert headers == expected_headers
    
    # Check data rows
    assert len(lines) == 4  # 1 header + 3 data rows


def test_export_sales_detailed_excel_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful detailed Excel export of sales (one row per item)."""
    try:
        excel_buffer = export_sales_detailed_excel(db_session, user_id=test_user.id)
        
        assert isinstance(excel_buffer, BytesIO)
        assert excel_buffer.getbuffer().nbytes > 0
        
        from openpyxl import load_workbook
        excel_buffer.seek(0)
        wb = load_workbook(excel_buffer)
        
        assert "Articles vendus" in wb.sheetnames
        ws = wb["Articles vendus"]
        
        # Check headers
        headers = [cell.value for cell in ws[1]]
        expected_headers = ["N° Vente", "Date", "Client", "Téléphone", "Référence produit", "Nom produit", "Quantité", "Prix unitaire", "Total ligne"]
        assert headers == expected_headers
        
        # Check data rows (should have 3 items, one per sale)
        assert ws.max_row == 4  # 1 header + 3 data rows
        
    except ImportError:
        pytest.skip("openpyxl not installed")


def test_export_sales_detailed_csv_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful detailed CSV export of sales (one row per item)."""
    csv_buffer = export_sales_detailed_csv(db_session, user_id=test_user.id)
    
    assert csv_buffer is not None
    csv_content = csv_buffer.getvalue()
    
    # Check headers
    lines = csv_content.strip().split('\n')
    headers = lines[0].split(',')
    expected_headers = ["N° Vente", "Date", "Client", "Téléphone", "Référence produit", "Nom produit", "Quantité", "Prix unitaire", "Total ligne"]
    assert headers == expected_headers
    
    # Check data rows
    assert len(lines) == 4  # 1 header + 3 data rows


def test_export_payments_excel_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful Excel export of payments."""
    try:
        excel_buffer = export_payments_excel(db_session, user_id=test_user.id)
        
        assert isinstance(excel_buffer, BytesIO)
        assert excel_buffer.getbuffer().nbytes > 0
        
        from openpyxl import load_workbook
        excel_buffer.seek(0)
        wb = load_workbook(excel_buffer)
        
        assert "Paiements" in wb.sheetnames
        ws = wb["Paiements"]
        
        # Check headers
        headers = [cell.value for cell in ws[1]]
        expected_headers = ["ID paiement", "N° vente", "Date", "Client", "Montant", "Moyen de paiement"]
        assert headers == expected_headers
        
        # Check data rows (should have 3 payments total)
        assert ws.max_row == 4  # 1 header + 3 data rows
        
    except ImportError:
        pytest.skip("openpyxl not installed")


def test_export_payments_csv_success(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test successful CSV export of payments."""
    csv_buffer = export_payments_csv(db_session, user_id=test_user.id)
    
    assert csv_buffer is not None
    csv_content = csv_buffer.getvalue()
    
    # Check headers
    lines = csv_content.strip().split('\n')
    headers = lines[0].split(',')
    expected_headers = ["ID paiement", "N° vente", "Date", "Client", "Montant", "Moyen de paiement"]
    assert headers == expected_headers
    
    # Check data rows
    assert len(lines) == 4  # 1 header + 3 data rows


def test_export_with_status_filter(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test export with status filter."""
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id, status="partially_paid")
    
    csv_content = csv_buffer.getvalue()
    lines = csv_content.strip().split('\n')
    
    # Should only have 1 data row (the partially paid sale)
    assert len(lines) == 2  # 1 header + 1 data row


def test_export_with_date_filter(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test export with date filter."""
    from datetime import datetime, timedelta
    
    # Get today's date
    today = datetime.now().date()
    yesterday = today - timedelta(days=1)
    
    # Export with date filter that should include all sales
    csv_buffer = export_sales_csv(
        db_session, 
        user_id=test_user.id,
        date_from=yesterday.isoformat(),
        date_to=today.isoformat()
    )
    
    csv_content = csv_buffer.getvalue()
    lines = csv_content.strip().split('\n')
    
    # Should have all 3 sales
    assert len(lines) == 4  # 1 header + 3 data rows


def test_export_user_isolation(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test that exports respect user isolation."""
    # Create another user
    other_user = User(
        email="other@example.com",
        full_name="Other User",
        hashed_password="hashed_password",
        is_active=True,
    )
    db_session.add(other_user)
    db_session.commit()
    
    # Export with other user should return empty
    csv_buffer = export_sales_csv(db_session, user_id=other_user.id)
    csv_content = csv_buffer.getvalue()
    lines = csv_content.strip().split('\n')
    
    # Should only have header
    assert len(lines) == 1  # Only header, no data rows


def test_export_numeric_values(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test that numeric values are exported as numbers, not strings."""
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    lines = csv_content.strip().split('\n')
    
    # Check a data row
    data_line = lines[1].split(',')
    
    # Total, Paid, and Reste should be numeric (no "F" suffix)
    total_col = data_line[5]  # Total column
    assert "F" not in total_col  # Should not contain currency symbol
    
    # Should be parseable as float
    try:
        float(total_col)
    except ValueError:
        pytest.fail(f"Total value '{total_col}' should be numeric")


def test_export_client_comptoir(db_session: Session, test_user: User, test_product: Product):
    """Test export handles sales without clients (client comptoir)."""
    from app.models.sale_item import SaleItem
    from app.services.sale_service import generate_invoice_number
    
    # Create sale without client
    invoice_number = generate_invoice_number(db_session)
    sale = Sale(
        client_id=None,
        user_id=test_user.id,
        invoice_number=invoice_number,
        status=SaleStatus.UNPAID,
        subtotal=Decimal("100.00"),
        discount_amount=Decimal("0"),
        tax_rate=Decimal("0"),
        tax_amount=Decimal("0"),
        total_amount=Decimal("100.00"),
        amount_paid=Decimal("0"),
    )
    db_session.add(sale)
    db_session.flush()
    
    sale_item = SaleItem(
        sale_id=sale.id,
        product_id=test_product.id,
        product_name=test_product.name,
        product_reference=test_product.reference,
        unit_price=Decimal("100.00"),
        quantity=1,
        discount_amount=Decimal("0"),
        line_total=Decimal("100.00"),
    )
    db_session.add(sale_item)
    db_session.commit()
    db_session.refresh(sale)
    
    # Export should handle null client
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    assert csv_content is not None
    lines = csv_content.strip().split('\n')
    
    # Should have the sale with "Client comptoir"
    assert len(lines) >= 2  # At least header + 1 data row


def test_export_historical_data(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test that exports use historical data from sale_items."""
    csv_buffer = export_sales_detailed_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    lines = csv_content.strip().split('\n')
    
    # Check that product name and reference are from sale_items (historical)
    data_line = lines[1].split(',')
    product_name = data_line[5]  # Nom produit column
    product_reference = data_line[4]  # Référence produit column
    
    assert product_name == "Test Product"
    assert product_reference == "PROD001"


def test_export_quantity_business_logic(db_session: Session, test_user: User, test_client: Client, test_product: Product):
    """Test that exported quantities represent business logic (not grouped input)."""
    from app.models.sale_item import SaleItem
    from app.services.sale_service import generate_invoice_number
    
    # Create sale with quantity 60 (business logic quantity)
    invoice_number = generate_invoice_number(db_session)
    sale = Sale(
        client_id=test_client.id,
        user_id=test_user.id,
        invoice_number=invoice_number,
        status=SaleStatus.UNPAID,
        subtotal=Decimal("6000.00"),
        discount_amount=Decimal("0"),
        tax_rate=Decimal("0"),
        tax_amount=Decimal("0"),
        total_amount=Decimal("6000.00"),
        amount_paid=Decimal("0"),
    )
    db_session.add(sale)
    db_session.flush()
    
    sale_item = SaleItem(
        sale_id=sale.id,
        product_id=test_product.id,
        product_name=test_product.name,
        product_reference=test_product.reference,
        unit_price=Decimal("100.00"),
        quantity=60,  # Business logic quantity (e.g., 5 × 12 pcs = 60)
        discount_amount=Decimal("0"),
        line_total=Decimal("6000.00"),
    )
    db_session.add(sale_item)
    db_session.commit()
    db_session.refresh(sale)
    
    # Export should contain 60, not 5 and 12
    csv_buffer = export_sales_detailed_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    lines = csv_content.strip().split('\n')
    data_line = lines[1].split(',')
    quantity = data_line[6]  # Quantité column
    
    assert quantity == "60"  # Should be the business logic quantity


def test_export_french_characters(db_session: Session, test_user: User, test_client: Client):
    """Test that exports handle French characters correctly."""
    # Create client with French characters
    test_client.name = "Client Français ÉÀÙ"
    db_session.commit()
    
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    # Should contain French characters
    assert "Français" in csv_content or "Fran" in csv_content  # May be encoded


def test_export_payment_method_labels(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test that payment methods are exported with French labels."""
    csv_buffer = export_payments_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    # Should contain French payment method labels
    assert "Espèces" in csv_content or "Mobile Money" in csv_content


def test_export_read_only(db_session: Session, test_user: User, test_sales: list[Sale]):
    """Test that exports are read-only and don't modify data."""
    # Get initial sale count
    initial_count = db_session.query(Sale).filter(Sale.user_id == test_user.id).count()
    
    # Perform export
    export_sales_csv(db_session, user_id=test_user.id)
    
    # Check that data wasn't modified
    final_count = db_session.query(Sale).filter(Sale.user_id == test_user.id).count()
    assert initial_count == final_count


def test_export_empty_dataset(db_session: Session, test_user: User):
    """Test export with no data returns only headers."""
    csv_buffer = export_sales_csv(db_session, user_id=test_user.id)
    csv_content = csv_buffer.getvalue()
    
    lines = csv_content.strip().split('\n')
    
    # Should only have header
    assert len(lines) == 1
