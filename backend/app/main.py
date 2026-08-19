"""Adem$tore FastAPI application entry point."""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import auth, clients, dashboard, payments, products, sales, shop_settings

settings = get_settings()

# Create upload directory if it doesn't exist
upload_dir = Path(settings.UPLOAD_DIR)
upload_dir.mkdir(exist_ok=True)

# Define security scheme for Swagger UI
security_scheme = {
    "type": "http",
    "scheme": "bearer",
    "bearerFormat": "JWT",
    "description": "JWT token for authentication. Get it from POST /api/auth/login"
}

app = FastAPI(
    title=settings.APP_NAME,
    description="API de gestion commerciale Adem$tore",
    version="0.1.0",
    openapi_components={
        "securitySchemes": {
            "BearerAuth": security_scheme
        }
    },
    openapi_security=[{"BearerAuth": []}]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(products.router, prefix="/api/products", tags=["Products"])
app.include_router(clients.router, prefix="/api/clients", tags=["Clients"])
app.include_router(sales.router, prefix="/api/sales", tags=["sales"])
app.include_router(payments.router, prefix="/api/payments", tags=["payments"])
app.include_router(shop_settings.router, prefix="/api/shop-settings", tags=["shop settings"])

# Serve uploaded files
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")


@app.get("/")
def health_check() -> dict[str, str]:
    """Verify that the API is running."""
    return {"message": "Adem$tore API is running"}
