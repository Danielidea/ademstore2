"""General helper functions for Adem$tore."""

from decimal import Decimal


def calculate_line_total(
    unit_price: Decimal,
    quantity: int,
    discount_amount: Decimal = Decimal("0"),
) -> Decimal:
    """Calculate the total for a sale line item."""
    return (unit_price * quantity) - discount_amount
