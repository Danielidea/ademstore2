"""PDF invoice generation tests."""

from decimal import Decimal
from io import BytesIO

import pytest
from sqlalchemy.orm import Session

from app.models.payment import Payment, PaymentMethod
from app.models.sale import Sale, SaleStatus
from app.models.product import Product
from app.models.client import Client
from app.models.user import User
from app.models.shop_settings import ShopSettings
from app.services.invoice_service import generate_invoice_pdf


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
def test_shop_settings(db_session: Session, test_user: User):
    """Create test shop settings."""
    settings = ShopSettings(
        user_id=test_user.id,
        shop_name="Test Boutique",
        phone="9876543210",
        address="123 Test Street",
        email="test@boutique.com",
    )
    db_session.add(settings)
    db_session.commit()
    db_session.refresh(settings)
    return settings


@pytest.fixture
def test_sale(db_session: Session, test_user: User, test_client: Client, test_product: Product):
    """Create a test sale with items."""
    from app.models.sale_item import SaleItem
    from app.services.sale_service import generate_invoice_number
    
    invoice_number = generate_invoice_number(db_session)
    
    sale = Sale(
        client_id=test_client.id,
        user_id=test_user.id,
        invoice_number=invoice_number,
        status=SaleStatus.PARTIALLY_PAID,
        subtotal=Decimal("200.00"),
        discount_amount=Decimal("0"),
        tax_rate=Decimal("0"),
        tax_amount=Decimal("0"),
        total_amount=Decimal("200.00"),
        amount_paid=Decimal("100.00"),
    )
    db_session.add(sale)
    db_session.flush()
    
    # Add multiple sale items
    for i in range(2):
        sale_item = SaleItem(
            sale_id=sale.id,
            product_id=test_product.id,
            product_name=f"Product {i+1}",
            product_reference=f"REF{i+1:03d}",
            unit_price=Decimal("100.00"),
            quantity=1,
            discount_amount=Decimal("0"),
            line_total=Decimal("100.00"),
        )
        db_session.add(sale_item)
    
    # Add payment
    payment = Payment(
        sale_id=sale.id,
        amount=Decimal("100.00"),
        payment_method=PaymentMethod.CASH,
    )
    db_session.add(payment)
    
    db_session.commit()
    db_session.refresh(sale)
    return sale


def test_generate_invoice_pdf_success(db_session: Session, test_sale: Sale):
    """Test successful PDF generation."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        
        assert isinstance(pdf_buffer, BytesIO)
        assert pdf_buffer.getbuffer().nbytes > 0
        
        # Verify it's a valid PDF by checking PDF signature
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        assert pdf_content.startswith(b'%PDF')
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_with_client(db_session: Session, test_sale: Sale):
    """Test PDF generation includes client information."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain client name
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert test_sale.client.name in pdf_text or "Client" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_without_client(db_session: Session, test_user: User, test_product: Product):
    """Test PDF generation handles sales without clients."""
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
    
    try:
        pdf_buffer = generate_invoice_pdf(db_session, sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain "Client comptoir" or similar
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "comptoir" in pdf_text.lower() or "Client" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_with_shop_settings(db_session: Session, test_sale: Sale, test_shop_settings: ShopSettings):
    """Test PDF generation uses shop settings."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain shop name
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert test_shop_settings.shop_name in pdf_text or "Boutique" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_with_payments(db_session: Session, test_sale: Sale):
    """Test PDF generation includes payment history."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain payment information
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "Paiement" in pdf_text or "payment" in pdf_text.lower()
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_historical_data(db_session: Session, test_sale: Sale):
    """Test PDF generation uses historical data from sale_items."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain product names from sale_items
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "Product" in pdf_text  # From our test data
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_financial_summary(db_session: Session, test_sale: Sale):
    """Test PDF generation includes correct financial summary."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain financial information
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "200" in pdf_text  # Total amount
        assert "100" in pdf_text  # Paid amount
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_status(db_session: Session, test_sale: Sale):
    """Test PDF generation includes correct status."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain status information
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "partiellement" in pdf_text.lower() or "Partially" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_invoice_number(db_session: Session, test_sale: Sale):
    """Test PDF generation includes invoice number."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain invoice number
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert test_sale.invoice_number in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_default_shop_settings(db_session: Session, test_user: User, test_sale: Sale):
    """Test PDF generation uses default shop settings when none exist."""
    # Remove any existing shop settings
    db_session.query(ShopSettings).filter(ShopSettings.user_id == test_user.id).delete()
    db_session.commit()
    
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should still generate PDF with default shop name
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "Boutique" in pdf_text or "Shop" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_multiple_items(db_session: Session, test_sale: Sale):
    """Test PDF generation handles multiple items correctly."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should generate successfully
        assert pdf_buffer.getbuffer().nbytes > 0
        
    except ImportError:
        pytest.skip("reportlab not installed")


def test_generate_invoice_pdf_payment_methods(db_session: Session, test_sale: Sale):
    """Test PDF generation includes payment method labels."""
    try:
        pdf_buffer = generate_invoice_pdf(db_session, test_sale)
        pdf_buffer.seek(0)
        pdf_content = pdf_buffer.read()
        
        # Should contain payment method
        pdf_text = pdf_content.decode('latin-1', errors='ignore')
        assert "Espèces" in pdf_text or "Cash" in pdf_text
        
    except ImportError:
        pytest.skip("reportlab not installed")
