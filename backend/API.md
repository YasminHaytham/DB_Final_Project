# Bookstore API

Base URL during local development: `http://127.0.0.1:8000`

Interactive docs: `/docs`

## Conventions

- JSON request and response bodies use `application/json`.
- Customer endpoints require `Authorization: Bearer <access_token>`, except signup and login.
- Prices are decimal amounts. Responses serialize decimal values as strings. The server calculates prices from the database; clients must not supply prices.
- User and order IDs are integers. Books are identified by their ISBN strings.
- Text search filters can be combined. When multiple filters are supplied, a book must match all of them.
- `available` is `true` when `quantity_available > 0`.
- Errors use FastAPI's `{"detail": "message"}` format unless otherwise documented.
- Never store or log a full card number or CVV. Checkout validates card fields for the project demo; it does not process a real payment.

## Authentication

### `POST /auth/signup`

Create a customer account.

Request:

```json
{
  "username": "mona",
  "first_name": "Mona",
  "last_name": "Hassan",
  "email": "mona@example.com",
  "phone": "01012345678",
  "shipping_address": "Cairo, Egypt",
  "password": "example-password"
}
```

Response `201 Created`:

```json
{
  "id": 42,
  "username": "mona",
  "first_name": "Mona",
  "last_name": "Hassan",
  "email": "mona@example.com",
  "phone": "01012345678",
  "shipping_address": "Cairo, Egypt",
  "role": "Customer"
}
```

Errors: `409 Conflict` if the username or email is already registered; `422 Unprocessable Entity` if input is invalid.

### `POST /auth/login`

Authenticate a customer.

Request:

```json
{
  "username": "mona",
  "password": "example-password"
}
```

Response `200 OK`:

```json
{
  "access_token": "<token>",
  "token_type": "bearer",
  "user": {
    "id": 42,
    "username": "mona",
    "first_name": "Mona",
    "last_name": "Hassan",
    "email": "mona@example.com",
    "phone": "01012345678",
    "shipping_address": "Cairo, Egypt",
    "role": "Customer"
  }
}
```

Errors: `401 Unauthorized` for incorrect credentials.

### `POST /auth/logout`

Clear the customer's cart and invalidate their session/token.

Requires authentication.

Response `200 OK`:

```json
{
  "message": "Logged out"
}
```

> Implementation note: server-side token invalidation needs a session or token-revocation mechanism. Agree with Back End B on whether the database will include a sessions table.

## Profile

### `GET /profile`

Get the signed-in customer's profile.

Response `200 OK`:

```json
{
  "id": 42,
  "username": "mona",
  "email": "mona@example.com",
  "first_name": "Mona",
  "last_name": "Hassan",
  "phone": "01012345678",
  "shipping_address": "Cairo, Egypt",
  "role": "Customer"
}
```

`role` is either `Admin` or `Customer`. Phone and shipping address may be null for an admin.

### `PATCH /profile`

Update the signed-in customer's editable profile fields.

Request:

```json
{
  "first_name": "Mona",
  "email": "mona.a@example.com",
  "phone": "01012345678",
  "shipping_address": "Cairo, Egypt"
}
```

Editable fields are `first_name`, `last_name`, `email`, `phone`, and `shipping_address`. Only supplied fields are changed. Omit unchanged fields instead of sending null. The profile ID, username, and role are read only.

Response `200 OK`: the updated profile, in the same shape as `GET /profile`.

Errors: `409 Conflict` if the new email is already used.

### `PATCH /profile/password`

Change the signed-in customer's password.

Request:

```json
{
  "current_password": "old-password",
  "new_password": "new-password"
}
```

Response `204 No Content`.

Errors: `400 Bad Request` if the current password is incorrect; `422 Unprocessable Entity` if the new password is invalid.

## Books and search

### `GET /books/search`

Search by ISBN, title, category, author, and/or publisher.

Query parameters are optional:

- `isbn`: exact ISBN match
- `title`: partial, case-insensitive match
- `category`: category match
- `author`: partial, case-insensitive match
- `publisher`: partial, case-insensitive match

Example:

```http
GET /books/search?title=Clean&category=Science
```

Response `200 OK`:

```json
{
  "items": [
    {
      "isbn": "9780132350884",
      "title": "Clean Code",
      "category": "Science",
      "authors": ["Robert C. Martin"],
      "publisher": "Pearson",
      "publication_year": 2008,
      "unit_price": "450.00",
      "quantity_available": 80,
      "available": true
    }
  ],
  "count": 1
}
```

An empty search returns `{"items": [], "count": 0}`.

## Cart

### `GET /cart`

View the signed-in customer's cart. Prices and totals are calculated by the server.

Response `200 OK`:

```json
{
  "items": [
    {
      "isbn": "9780132350884",
      "title": "Clean Code",
      "quantity": 2,
      "unit_price": "450.00",
      "line_total": "900.00"
    }
  ],
  "total": "900.00"
}
```

### `POST /cart/items`

Add a book to the cart or increase its existing quantity.

Request:

```json
{
  "isbn": "9780132350884",
  "quantity": 2
}
```

Response `200 OK`: the updated cart, in the same shape as `GET /cart`.

Errors: `404 Not Found` if the book does not exist; `409 Conflict` if the requested quantity exceeds available stock.

### `DELETE /cart/items/{isbn}`

Remove a book from the signed-in customer's cart.

Response `204 No Content`.

Errors: `404 Not Found` if the book is not in the cart.

## Checkout

### `POST /checkout`

Validate checkout details, create a sale and sale items, deduct stock, then clear the cart. All database changes must succeed or roll back together.

Request:

```json
{
  "card_number": "4111111111111111",
  "expiry_month": 12,
  "expiry_year": 2028,
  "cvv": "123"
}
```

Response `201 Created`:

```json
{
  "order_id": 105,
  "created_at": "2026-12-14T12:30:00Z",
  "items": [
    {
      "isbn": "9780132350884",
      "title": "Clean Code",
      "quantity": 2,
      "unit_price": "450.00",
      "line_total": "900.00"
    }
  ],
  "total": "900.00"
}
```

Errors:

- `400 Bad Request` for invalid or expired card details.
- `400 Bad Request` if the cart is empty.
- `409 Conflict` if stock is insufficient.
- `401 Unauthorized` if the customer is not signed in.

The card fields are for demo validation only. Do not persist them or include them in logs.

## Past orders

### `GET /orders/past_orders`

List the signed-in customer's previous orders, newest first.

Response `200 OK`:

```json
{
  "items": [
    {
      "order_id": 105,
      "created_at": "2026-12-14T12:30:00Z",
      "total": "900.00",
      "books": [
        {
          "isbn": "9780132350884",
          "title": "Clean Code",
          "quantity": 2,
          "unit_price": "450.00",
          "line_total": "900.00"
        }
      ]
    }
  ],
  "count": 1
}
```

A customer can only see their own orders.

## Status codes

- `200`: successful read or update
- `201`: resource created
- `204`: successful operation with no response body
- `400`: request cannot be completed
- `401`: missing or invalid authentication
- `404`: requested resource not found
- `409`: request conflicts with current data, such as duplicate email or insufficient stock
- `422`: request fields failed validation
