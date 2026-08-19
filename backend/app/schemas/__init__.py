"""Pydantic schemas for Adem$tore API."""

from app.schemas.auth import Token, UserCreate, UserResponse, UserUpdate
from app.schemas.client import ClientCreate, ClientResponse, ClientUpdate
from app.schemas.payment import PaymentCreate, PaymentResponse, PaymentUpdate
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate
from app.schemas.sale import SaleCreate, SaleItemCreate, SaleItemResponse, SaleResponse, SaleUpdate
from app.schemas.shop_settings import (
    ShopSettingsCreate,
    ShopSettingsResponse,
    ShopSettingsUpdate,
)

__all__ = [
    "UserCreate",
    "UserUpdate",
    "UserResponse",
    "Token",
    "ProductCreate",
    "ProductUpdate",
    "ProductResponse",
    "ClientCreate",
    "ClientUpdate",
    "ClientResponse",
    "SaleCreate",
    "SaleUpdate",
    "SaleResponse",
    "SaleItemCreate",
    "SaleItemResponse",
    "PaymentCreate",
    "PaymentUpdate",
    "PaymentResponse",
    "ShopSettingsCreate",
    "ShopSettingsUpdate",
    "ShopSettingsResponse",
]
