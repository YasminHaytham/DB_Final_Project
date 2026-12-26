"""Pydantic request and response models for the bookstore API.

These models validate HTTP data and document it in FastAPI's /docs page.
They do not define or create database tables; those belong in database/schema.sql.
"""

from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, model_validator


class APIModel(BaseModel):
    """Shared settings for API models populated from Python/database objects."""

    model_config = ConfigDict(from_attributes=True)


ISBN = Annotated[str, Field(min_length=1, max_length=17)]
BookPrice = Annotated[Decimal, Field(gt=0, max_digits=8, decimal_places=2)]
Amount = Annotated[Decimal, Field(ge=0, decimal_places=2)]


class UserRole(str, Enum):
    ADMIN = "Admin"
    CUSTOMER = "Customer"


class BookCategory(str, Enum):
    SCIENCE = "Science"
    ART = "Art"
    RELIGION = "Religion"
    HISTORY = "History"
    GEOGRAPHY = "Geography"


# Authentication and customer profile
class SignupRequest(APIModel):
    username: str = Field(min_length=1, max_length=50)
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(min_length=1, max_length=50)
    email: str = Field(
        min_length=3,
        max_length=100,
        pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$",
    )
    phone: str = Field(min_length=1, max_length=20)
    shipping_address: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class AdminUserCreateRequest(SignupRequest):
    phone: str | None = Field(default=None, min_length=1, max_length=20)
    shipping_address: str | None = Field(default=None, min_length=1, max_length=255)
    role: UserRole

    @model_validator(mode="after")
    def require_customer_contact_details(self):
        if self.role == UserRole.CUSTOMER:
            if not self.phone:
                raise ValueError("Phone number is required for customer accounts")
            if not self.shipping_address:
                raise ValueError("Shipping address is required for customer accounts")
        return self


class LoginRequest(APIModel):
    username: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=128)


class LogoutResponse(APIModel):
    message: str = "Logged out"


class ProfileUpdateRequest(APIModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=50)
    last_name: str | None = Field(default=None, min_length=1, max_length=50)
    email: str | None = Field(
        default=None,
        min_length=3,
        max_length=100,
        pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$",
    )
    phone: str | None = Field(default=None, min_length=1, max_length=20)
    shipping_address: str | None = Field(default=None, min_length=1, max_length=255)

    @model_validator(mode="after")
    def reject_null_fields(self):
        if any(value is None for value in self.model_dump(exclude_unset=True).values()):
            raise ValueError("Omit unchanged fields instead of sending null")
        return self


class ProfileResponse(APIModel):
    id: int
    username: str
    email: str
    first_name: str
    last_name: str
    phone: str | None
    shipping_address: str | None
    role: UserRole


class CustomerResponse(ProfileResponse):
    """Customer details returned after signup."""


class TokenResponse(APIModel):
    access_token: str
    token_type: str = "bearer"
    user: ProfileResponse


class PasswordChangeRequest(APIModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Book search
class BookResponse(APIModel):
    isbn: ISBN
    title: str
    category: BookCategory
    authors: list[str]
    publisher: str
    publication_year: int = Field(gt=0, le=32767)
    unit_price: BookPrice
    quantity_available: int = Field(ge=0)
    threshold: int = Field(ge=0)
    available: bool


class BookSearchResponse(APIModel):
    items: list[BookResponse]
    count: int = Field(ge=0)


class BookCreateRequest(APIModel):
    isbn: ISBN
    title: str = Field(min_length=1, max_length=255)
    category: BookCategory
    authors: list[str] = Field(min_length=1)
    publisher: str = Field(min_length=1, max_length=100)
    publisher_address: str | None = Field(default=None, max_length=255)
    publisher_phones: list[str] = Field(default_factory=list)
    publication_year: int = Field(gt=0, le=32767)
    unit_price: BookPrice
    quantity: int = Field(ge=0)
    threshold: int = Field(ge=0)


class BookUpdateRequest(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    category: BookCategory | None = None
    publication_year: int | None = Field(default=None, gt=0, le=32767)
    unit_price: BookPrice | None = None
    quantity: int | None = Field(default=None, ge=0)
    threshold: int | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def reject_null_fields(self):
        if any(v is None for v in self.model_dump(exclude_unset=True).values()):
            raise ValueError("Omit unchanged fields instead of sending null")
        return self


# Cart
class CartItemRequest(APIModel):
    isbn: ISBN
    quantity: int = Field(gt=0)


class CartItemResponse(APIModel):
    isbn: ISBN
    title: str
    quantity: int = Field(gt=0)
    unit_price: BookPrice
    line_total: Amount


class CartResponse(APIModel):
    items: list[CartItemResponse]
    total: Amount


# Checkout and customer order history
class CheckoutRequest(APIModel):
    # These fields are for demo validation only. Never persist or log them.
    card_number: str = Field(pattern=r"^\d{12,19}$")
    expiry_month: int = Field(ge=1, le=12)
    expiry_year: int = Field(ge=2000, le=2200)
    cvv: str = Field(pattern=r"^\d{3,4}$")


class OrderItemResponse(APIModel):
    isbn: ISBN
    title: str
    quantity: int = Field(gt=0)
    unit_price: BookPrice
    line_total: Amount


class OrderResponse(APIModel):
    order_id: int
    created_at: datetime
    total: Amount
    books: list[OrderItemResponse]


class CheckoutResponse(APIModel):
    order_id: int
    created_at: datetime
    total: Amount
    items: list[OrderItemResponse]


class OrderHistoryResponse(APIModel):
    items: list[OrderResponse]
    count: int = Field(ge=0)


#Publisher Order
class PublisherOrderCreateRequest(APIModel):
    isbn: ISBN
    quantity: int = Field(gt=0)


class PublisherOrderResponse(APIModel):
    order_id: int
    isbn: ISBN
    title: str
    quantity: int = Field(gt=0)
    status: str
    order_date: datetime
    ordered_by: int | None


class PublisherOrderListResponse(APIModel):
    items: list[PublisherOrderResponse]
    count: int = Field(ge=0)
