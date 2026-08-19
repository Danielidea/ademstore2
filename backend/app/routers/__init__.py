"""HTTP routers for Adem$tore API."""

from app.routers import auth, clients, payments, products, sales, shop_settings

__all__ = ["auth", "products", "clients", "sales", "payments"]
