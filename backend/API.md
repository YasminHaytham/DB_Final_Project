# Bookstore API

Base URL during local development: `http://127.0.0.1:8000`

Interactive docs: `/docs`

## Conventions

- JSON request and response bodies use `application/json`.
- All endpoints require `Authorization: Bearer <access_token>`, except signup, login and book search.
- Endpoints under `/admin` and `/reports` require a token whose user has the `Admin` role. A customer token gets `403 Forbidden`.
- Prices are decimal amounts. Responses serialize decimal values as strings, except the report endpoints, which return plain JSON numbers. The server calculates prices from the database; clients must not supply prices.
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

The public signup endpoint always creates a `Customer`; it does not accept a role field.

### `POST /auth/login`

Authenticate a user (customer or admin).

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

The access token is a signed token with a short lifetime (currently 1 hour). After it expires, requests return `401` and the user must log in again.

### `POST /auth/logout`

Empty the signed-in user's cart.

Requires authentication.

Response `200 OK`:

```json
{
  "message": "Logged out"
}
```

> Implementation note: tokens are stateless, so the server does not revoke them. The client must call this endpoint first (it needs the token to identify the cart), then delete the stored token and redirect to the login page.

## Profile

### `GET /profile`

Get the signed-in user's profile.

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

Update the signed-in user's editable profile fields.

Request:

```json
{
  "first_name": "Mona",
  "email": "mona.a@example.com",
  "phone": "01012345678",
  "shipping_address": "Cairo, Egypt"
}
```

Editable fields are `first_name`, `last_name`, `email`, `phone`, and `shipping_address`. Only supplied fields are changed, so a single field is enough. Omit unchanged fields instead of sending null or an empty string. The profile ID, username, and role are read only.

Response `200 OK`: the updated profile, in the same shape as `GET /profile`.

Errors: `400 Bad Request` if no fields are supplied; `409 Conflict` if the new email is already used; `422 Unprocessable Entity` if input is invalid.

### `PATCH /profile/password`

Change the signed-in user's password.

Request:

```json
{
  "current_password": "old-password",
  "new_password": "new-password"
}
```

Response `204 No Content`.

Errors: `400 Bad Request` if the current password is incorrect; `422 Unprocessable Entity` if the new password is invalid (minimum 8 characters).

## Books and search

### `GET /books/search`

Search by ISBN, title, category, author, and/or publisher. No authentication is required.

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

Validate checkout details, create an order and its order items, deduct stock, then clear the cart. All database changes succeed or roll back together.

Request:

```json
{
  "card_number": "4111111111111111",
  "expiry_month": 12,
  "expiry_year": 2028,
  "cvv": "123"
}
```

A card is valid through the last day of its expiry month. The card number must be 16 digits.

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

The card fields are for demo validation only. Only the last four digits of the card number are stored. The CVV is never stored or logged.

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

## Admin

All endpoints in this section require an `Admin` token.

### `POST /admin/users`

Create a customer or administrator account. The request uses the signup profile fields and includes `role` with either `Customer` or `Admin`. Passwords are stored as hashes.

Errors: `409 Conflict` if the username or email is already registered; `403 Forbidden` for a non-admin; `422 Unprocessable Entity` if input is invalid.

### `POST /admin/books`

Add a new book. The ISBN is entered by the admin. Authors and the publisher are created if they do not exist yet. All inserts succeed or roll back together.

Request:

```json
{
  "isbn": "9780000000001",
  "title": "Test Book",
  "category": "Science",
  "authors": ["Test Author"],
  "publisher": "Pearson",
  "publication_year": 2020,
  "unit_price": "100.50",
  "quantity": 10,
  "threshold": 3
}
```

`category` is one of `Science`, `Art`, `Religion`, `History`, `Geography`. `unit_price` must be greater than 0; `quantity` and `threshold` must be 0 or more.

Response `201 Created`: the new book, in the same shape as an item from `GET /books/search`.

Errors: `409 Conflict` if the ISBN already exists; `422 Unprocessable Entity` if input is invalid; `403 Forbidden` for a non-admin.

### `PATCH /admin/books/{isbn}`

Modify an existing book. Only supplied fields are changed.

Request (any of these fields):

```json
{
  "title": "New title",
  "category": "Art",
  "publication_year": 2021,
  "unit_price": "120.00",
  "quantity": 40,
  "threshold": 5
}
```

`quantity` is the new total stock, intended for corrections. Restocking normally happens by confirming a publisher order. If a change lowers the stock below the threshold, a Pending publisher order is created automatically. Omit unchanged fields instead of sending null.

Response `200 OK`: the updated book, in the same shape as an item from `GET /books/search`.

Errors: `400 Bad Request` if no fields are supplied or the database rejects the change (for example, negative stock); `404 Not Found` if the book does not exist; `422 Unprocessable Entity` if input is invalid.

### `GET /admin/publisher-orders`

List publisher orders, newest first.

Query parameter (optional): `status`, either `Pending` (default) or `Confirmed`.

Response `200 OK`:

```json
{
  "items": [
    {
      "order_id": 3,
      "isbn": "9780596007126",
      "title": "Head First Design Patterns",
      "quantity": 25,
      "status": "Pending",
      "order_date": "2026-11-20T09:00:00",
      "ordered_by": null
    }
  ],
  "count": 1
}
```

`ordered_by` is the admin's user ID, or `null` for an order created automatically by the stock trigger.

Errors: `400 Bad Request` for an invalid `status`.

### `POST /admin/publisher-orders`

Place a publisher order manually. The order starts as `Pending`.

Request:

```json
{
  "isbn": "9780132350884",
  "quantity": 25
}
```

Response `201 Created`: the new order, in the same shape as an item from `GET /admin/publisher-orders`.

Errors: `404 Not Found` if the book does not exist; `422 Unprocessable Entity` if the quantity is not greater than 0.

### `PATCH /admin/publisher-orders/{order_id}/confirm`

Confirm a pending publisher order. The book's stock increases by the order quantity. This is done by the database when the status changes from `Pending` to `Confirmed`, so confirming an order twice never adds stock twice.

No request body.

Response `200 OK`: the confirmed order, in the same shape as an item from `GET /admin/publisher-orders`.

Errors: `404 Not Found` if the order does not exist; `409 Conflict` if it is already confirmed.

## Reports

All endpoints in this section require an `Admin` token. Report endpoints return plain JSON numbers for amounts and counts.

### `GET /reports/sales`

Total books sold and total sales for a date range, including both the start and end dates.

Query parameters (both required): `start_date` and `end_date`, in `YYYY-MM-DD` format.

```http
GET /reports/sales?start_date=2026-09-01&end_date=2026-12-18
```

Response `200 OK`:

```json
{
  "start_date": "2026-09-01",
  "end_date": "2026-12-18",
  "number_of_books_sold": 32,
  "total_sales": 10640.0
}
```

A range with no sales returns zeros.

Errors: `400 Bad Request` if `start_date` is after `end_date`; `422 Unprocessable Entity` for an invalid date.

### `GET /reports/top-customers`

The 5 customers who spent the most over the last 3 months, highest first.

Response `200 OK`:

```json
{
  "items": [
    {
      "user_id": 2,
      "first_name": "Ahmed",
      "last_name": "Ali",
      "total_purchase": 2930.0
    }
  ],
  "count": 1
}
```

### `GET /reports/top-books`

The 3 best-selling books in a category, by copies sold.

Query parameter (required): `category`, one of `Science`, `Art`, `Religion`, `History`, `Geography`.

```http
GET /reports/top-books?category=Art
```

Response `200 OK`:

```json
{
  "category": "Art",
  "items": [
    {
      "isbn": "9780141439518",
      "title": "Pride and Prejudice",
      "copies_sold": 7
    }
  ],
  "count": 1
}
```

A category with no sales returns an empty `items` list.

Errors: `422 Unprocessable Entity` for an invalid category.

### `GET /reports/publisher-orders/count`

How many times a book has been ordered from its publisher.

Query parameter (required): `isbn`.

```http
GET /reports/publisher-orders/count?isbn=9780132350884
```

Response `200 OK`:

```json
{
  "isbn": "9780132350884",
  "title": "Clean Code",
  "times_ordered": 1
}
```

A book that was never ordered returns `times_ordered: 0`.

Errors: `404 Not Found` if the book does not exist.

### `GET /reports/pending-publisher-orders`

All publisher orders that have not been confirmed yet, oldest first.

Response `200 OK`:

```json
{
  "items": [
    {
      "order_id": 3,
      "isbn": "9780596007126",
      "quantity": 25,
      "order_date": "2026-11-20T09:00:00"
    }
  ],
  "count": 1
}
```

## Status codes

- `200`: successful read or update
- `201`: resource created
- `204`: successful operation with no response body
- `400`: request cannot be completed, such as an invalid card, an empty cart, or a wrong current password
- `401`: missing, invalid or expired authentication
- `403`: the signed-in user does not have permission, such as a customer calling an admin or report endpoint
- `404`: requested resource not found
- `409`: request conflicts with current data, such as a duplicate email or ISBN, insufficient stock, or an already confirmed order
- `422`: request fields failed validation
