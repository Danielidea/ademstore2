"""Product service - business logic for product operations."""

from typing import Optional

from sqlalchemy.orm import Session

from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


class ProductNotFoundError(Exception):
    """Raised when a product is not found."""


class ProductReferenceConflictError(Exception):
    """Raised when a product reference already exists."""


def get_all_products(db: Session) -> list[Product]:
    """Get all products."""
    return db.query(Product).order_by(Product.id).all()


def get_product_by_id(db: Session, product_id: int) -> Product:
    """Get a product by ID."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise ProductNotFoundError(f"Product with id {product_id} not found")
    return product


def get_product_by_reference(db: Session, reference: str) -> Optional[Product]:
    """Get a product by reference."""
    return db.query(Product).filter(Product.reference == reference).first()


def create_product(db: Session, product_data: ProductCreate) -> Product:
    """Create a new product."""
    # Check if reference already exists
    existing = get_product_by_reference(db, product_data.reference)
    if existing:
        raise ProductReferenceConflictError(
            f"Product with reference '{product_data.reference}' already exists"
        )
    
    product = Product(
        reference=product_data.reference,
        name=product_data.name,
        image_url=product_data.image_url,
        normal_price=product_data.normal_price,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def update_product(db: Session, product_id: int, product_data: ProductUpdate) -> Product:
    """Update a product."""
    product = get_product_by_id(db, product_id)
    
    # Check reference conflict if reference is being changed
    if product_data.reference is not None and product_data.reference != product.reference:
        existing = get_product_by_reference(db, product_data.reference)
        if existing:
            raise ProductReferenceConflictError(
                f"Product with reference '{product_data.reference}' already exists"
            )
    
    # Update fields
    update_data = product_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    
    db.commit()
    db.refresh(product)
    return product


def delete_product(db: Session, product_id: int) -> None:
    """Delete a product. Historical sales are preserved via snapshot data in sale_items."""
    product = get_product_by_id(db, product_id)
    
    # Product can be deleted even if referenced in sale_items because:
    # - SaleItem stores snapshot data (product_name, product_reference, unit_price)
    # - product_id foreign key has ondelete="SET NULL"
    # - Historical sales remain intact
    
    db.delete(product)
    db.commit()
