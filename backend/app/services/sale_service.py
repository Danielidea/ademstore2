"""Sale business logic — transactional sale creation with validation and calculations."""

from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import uuid4

from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.client import Client
from app.models.product import Product
from app.models.sale import Sale, SaleStatus
from app.models.sale_item import SaleItem as SaleItemModel
from app.schemas.sale import SaleCreate, SaleItemCreate, SaleItemUpdate

if TYPE_CHECKING:
    from app.models.user import User


def generate_invoice_number(db: Session) -> str:
    """Generate a unique invoice number."""
    # Simple approach: find the highest existing invoice number and increment
    # Format: V followed by a zero-padded number (e.g., V001, V002)
    latest_sale = db.query(Sale).order_by(Sale.id.desc()).first()
    
    if latest_sale and latest_sale.invoice_number.startswith("V"):
        try:
            latest_num = int(latest_sale.invoice_number[1:])
            new_num = latest_num + 1
        except ValueError:
            new_num = 1
    else:
        new_num = 1
    
    return f"V{new_num:03d}"


def create_sale(db: Session, sale_data: SaleCreate, user_id: int | None = None) -> Sale:
    """
    Create a sale with items in a transaction.
    
    Validates:
    - Product exists
    - Client exists (if provided)
    - Quantity > 0
    - Unit price >= 0
    - No duplicate products in items
    
    Backend calculates:
    - line_total for each item
    - subtotal, total_amount for sale
    - product_name and product_reference snapshots
    - invoice_number
    """
    try:
        # Validate client exists if provided
        if sale_data.client_id:
            client = db.query(Client).filter(Client.id == sale_data.client_id).first()
            if not client:
                raise ValueError(f"Client with id {sale_data.client_id} does not exist")
        
        # Validate all products exist and merge duplicate products
        merged_items_map = {}
        for item in sale_data.items:
            if item.product_id in merged_items_map:
                merged_items_map[item.product_id].quantity += item.quantity
                merged_items_map[item.product_id].unit_price = item.unit_price
            else:
                merged_items_map[item.product_id] = SaleItemCreate(
                    product_id=item.product_id,
                    quantity=item.quantity,
                    unit_price=item.unit_price
                )
        
        final_items = list(merged_items_map.values())
        product_ids = {item.product_id for item in final_items}
        products = db.query(Product).filter(Product.id.in_(product_ids)).all()
        product_map = {p.id: p for p in products}
        
        missing_products = product_ids - set(product_map.keys())
        if missing_products:
            raise ValueError(f"Products with ids {missing_products} do not exist")

        
        # Generate invoice number
        invoice_number = generate_invoice_number(db)
        
        # Create sale
        sale = Sale(
            client_id=sale_data.client_id,
            user_id=user_id,
            invoice_number=invoice_number,
            status=SaleStatus.UNPAID,
            subtotal=Decimal("0"),
            discount_amount=Decimal("0"),
            tax_rate=Decimal("0"),
            tax_amount=Decimal("0"),
            total_amount=Decimal("0"),
            amount_paid=Decimal("0"),
        )
        
        db.add(sale)
        db.flush()  # Get the sale ID without committing
        
        # Create sale items with product snapshots and calculations
        subtotal = Decimal("0")
        for item_data in final_items:
            product = product_map[item_data.product_id]
            
            # Backend calculates line_total
            line_total = Decimal(str(item_data.quantity)) * item_data.unit_price
            subtotal += line_total
            
            sale_item = SaleItemModel(
                sale_id=sale.id,
                product_id=item_data.product_id,
                product_name=product.name,
                product_reference=product.reference,
                unit_price=item_data.unit_price,
                quantity=item_data.quantity,
                discount_amount=Decimal("0"),
                line_total=line_total,
            )
            db.add(sale_item)
        
        # Update sale totals
        sale.subtotal = subtotal
        sale.total_amount = subtotal
        
        db.commit()
        db.refresh(sale)
        
        return sale
    except Exception:
        db.rollback()
        raise


def get_sale(db: Session, sale_id: int, user_id: int | None = None) -> Sale | None:
    """Get a sale by ID with its items and payments. Optionally check user access."""
    query = db.query(Sale).options(
        joinedload(Sale.client),
        selectinload(Sale.items),
        selectinload(Sale.payments)
    ).filter(Sale.id == sale_id)
    
    if user_id is not None:
        query = query.filter(Sale.user_id == user_id)
    
    return query.first()


def get_sales(db: Session, skip: int = 0, limit: int = 100) -> list[Sale]:
    """Get all sales with pagination."""
    return db.query(Sale).order_by(Sale.created_at.desc()).offset(skip).limit(limit).all()


def add_sale_item(db: Session, sale_id: int, item_data: SaleItemCreate, user_id: int | None = None) -> SaleItemModel:
    """Add a new item to an existing sale."""
    # Validate sale exists and belongs to user
    sale = get_sale(db, sale_id, user_id)
    if not sale:
        raise ValueError("Sale not found")
    
    # Validate product exists
    product = db.query(Product).filter(Product.id == item_data.product_id).first()
    if not product:
        raise ValueError(f"Product with id {item_data.product_id} does not exist")
    
    # Check if product already exists in sale
    existing_item = db.query(SaleItemModel).filter(
        SaleItemModel.sale_id == sale_id,
        SaleItemModel.product_id == item_data.product_id
    ).first()
    
    if existing_item:
        raise ValueError("Product already exists in sale. Use update instead.")
    
    # Calculate line total
    line_total = Decimal(str(item_data.quantity)) * item_data.unit_price
    
    # Create sale item
    sale_item = SaleItemModel(
        sale_id=sale_id,
        product_id=item_data.product_id,
        product_name=product.name,
        product_reference=product.reference,
        unit_price=item_data.unit_price,
        quantity=item_data.quantity,
        discount_amount=Decimal("0"),
        line_total=line_total,
    )
    
    db.add(sale_item)
    
    # Update sale totals
    sale.subtotal += line_total
    sale.total_amount = sale.subtotal + sale.tax_amount - sale.discount_amount
    
    db.commit()
    db.refresh(sale_item)
    
    return sale_item


def update_sale_item(db: Session, sale_id: int, item_id: int, item_data: SaleItemUpdate, user_id: int | None = None) -> SaleItemModel:
    """Update an existing sale item."""
    # Validate sale exists and belongs to user
    sale = get_sale(db, sale_id, user_id)
    if not sale:
        raise ValueError("Sale not found")
    
    # Get sale item
    sale_item = db.query(SaleItemModel).filter(
        SaleItemModel.id == item_id,
        SaleItemModel.sale_id == sale_id
    ).first()
    
    if not sale_item:
        raise ValueError("Sale item not found")
    
    # Calculate new line total
    old_line_total = sale_item.line_total
    new_line_total = Decimal(str(item_data.quantity)) * item_data.unit_price
    
    # Update item
    sale_item.quantity = item_data.quantity
    sale_item.unit_price = item_data.unit_price
    sale_item.line_total = new_line_total
    
    # Update sale totals
    sale.subtotal = sale.subtotal - old_line_total + new_line_total
    sale.total_amount = sale.subtotal + sale.tax_amount - sale.discount_amount
    
    db.commit()
    db.refresh(sale_item)
    
    return sale_item


def delete_sale_item(db: Session, sale_id: int, item_id: int, user_id: int | None = None) -> None:
    """Delete a sale item."""
    # Validate sale exists and belongs to user
    sale = get_sale(db, sale_id, user_id)
    if not sale:
        raise ValueError("Sale not found")
    
    # Get sale item
    sale_item = db.query(SaleItemModel).filter(
        SaleItemModel.id == item_id,
        SaleItemModel.sale_id == sale_id
    ).first()
    
    if not sale_item:
        raise ValueError("Sale item not found")
    
    # Update sale totals before deletion
    sale.subtotal -= sale_item.line_total
    sale.total_amount = sale.subtotal + sale.tax_amount - sale.discount_amount
    
    # Delete item
    db.delete(sale_item)
    db.commit()
