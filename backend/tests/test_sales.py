"""Sale endpoint tests — verifying duplicate product merging."""

from decimal import Decimal

def test_create_sale_with_merged_duplicate_products(client):
    """Test creating a sale where a product is added multiple times, checking that quantities merge."""
    # 1. Create a product
    p_response = client.post(
        "/api/products",
        json={
            "reference": "TESTPROD",
            "name": "Test Product",
            "image_url": None,
            "normal_price": "100.00",
        },
    )
    assert p_response.status_code == 201
    product_id = p_response.json()["id"]

    # 2. Create a sale with duplicate items for this product
    sale_response = client.post(
        "/api/sales",
        json={
            "client_id": None,
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 2,
                    "unit_price": "100.00",
                },
                {
                    "product_id": product_id,
                    "quantity": 3,
                    "unit_price": "100.00",
                }
            ],
        },
    )
    
    assert sale_response.status_code == 201
    data = sale_response.json()
    
    # 3. Assertions: the duplicates must be merged into a single line item of quantity 5
    assert len(data["items"]) == 1
    item = data["items"][0]
    assert item["product_id"] == product_id
    assert item["quantity"] == 5
    assert Decimal(item["line_total"]) == Decimal("500.00")
    assert Decimal(data["total_amount"]) == Decimal("500.00")
