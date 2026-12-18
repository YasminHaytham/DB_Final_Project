"""Pydantic request and response models for the bookstore API.

These models validate HTTP data and document it in FastAPI's /docs page.
They do not define or create database tables; those belong in database/schema.sql.
"""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class APIModel(BaseModel):
    """Shared settings for API models populated from Python/database objects."""

    model_config = ConfigDict(from_attributes=True)


# Authentication and customer profile
class SignupRequest(APIModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(
        min_length=3,
        max_length=254,
        pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$",
    )
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(APIModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class CustomerResponse(APIModel):
    id: int
    name: str
    email: str


class TokenResponse(APIModel):
    access_token: str
    token_type: str = "bearer"


class LogoutResponse(APIModel):
    message: str = "Logged out"


class ProfileUpdateRequest(APIModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    email: str | None = Field(
        default=None,
        min_length=3,
        max_length=254,
        pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$",
    )


class PasswordChangeRequest(APIModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Book search
class BookResponse(APIModel):
    isbn: str
    title: str
    category: str
    authors: list[str]
    publisher: str
    publication_year: int = Field(ge=0)
    unit_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    quantity_available: int = Field(ge=0)
    available: bool


class BookSearchResponse(APIModel):
    items: list[BookResponse]
    count: int


# Cart
class CartItemRequest(APIModel):
    book_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class CartItemResponse(APIModel):
    book_id: int
    title: str
    quantity: int = Field(gt=0)
    unit_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    line_total: Decimal = Field(ge=0, max_digits=12, decimal_places=2)


class CartResponse(APIModel):
    items: list[CartItemResponse]
    total: Decimal = Field(ge=0, max_digits=12, decimal_places=2)


# Checkout and customer order history
class CheckoutRequest(APIModel):
    # These fields are for demo validation only. Never persist or log them.
    card_number: str = Field(pattern=r"^\d{12,19}$")
    expiry_month: int = Field(ge=1, le=12)
    expiry_year: int = Field(ge=2000, le=2200)
    cvv: str = Field(pattern=r"^\d{3,4}$")


class OrderItemResponse(APIModel):
    isbn: str
    title: str
    quantity: int = Field(gt=0)
    unit_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    line_total: Decimal = Field(ge=0, max_digits=12, decimal_places=2)


class OrderResponse(APIModel):
    order_id: int
    created_at: datetime
    total: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    books: list[OrderItemResponse]


class CheckoutResponse(APIModel):
    order_id: int
    created_at: datetime
    total: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    items: list[OrderItemResponse]


class OrderHistoryResponse(APIModel):
    items: list[OrderResponse]
    count: int = Field(ge=0)
