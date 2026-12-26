from contextlib import closing
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Response

from db import get_db
from schemas import CartItemRequest, CartResponse
from security import require_customer

router = APIRouter(prefix="/cart", tags=["cart"])

#gets the cart of the signed in user, so we take user_id as input
def load_cart(cursor, user_id):
    query = """
    SELECT
        c.ISBN AS isbn,
        b.title,
        c.quantity,
        b.price AS unit_price,
        c.quantity * b.price AS line_total
        FROM cart c
        JOIN book b ON c.ISBN = b.ISBN
        WHERE c.user_id = %s
        ORDER BY b.title
    """
    cursor.execute(query, (user_id,))
    items = cursor.fetchall()
    total = Decimal("0.00")
    for item in items:
        total += item["line_total"]
    return {"items": items, "total": total}


@router.get("", response_model=CartResponse)
def view_cart(user=Depends(require_customer)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cart = load_cart(cursor, user["user_id"])
    return cart


@router.post("/items", response_model=CartResponse)
def add_to_cart(body: CartItemRequest, user=Depends(require_customer)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT quantity FROM book WHERE ISBN = %s", (body.isbn,))
            book = cursor.fetchone()
            if not book:
                raise HTTPException(status_code=404, detail="Book not found")

            cursor.execute("SELECT quantity FROM cart WHERE user_id = %s AND ISBN = %s",
                           (user["user_id"], body.isbn))
            cart_row = cursor.fetchone()
            already_in_cart = cart_row["quantity"] if cart_row else 0
            new_quantity = already_in_cart + body.quantity
            if new_quantity > book["quantity"]:
                raise HTTPException(status_code=409,
                                    detail=f"Only {book['quantity']} copies available in stock")

            if cart_row:
                cursor.execute("UPDATE cart SET quantity = %s WHERE user_id = %s AND ISBN = %s",
                               (new_quantity, user["user_id"], body.isbn))
            else:
                cursor.execute("INSERT INTO cart (user_id, ISBN, quantity) VALUES (%s, %s, %s)",
                               (user["user_id"], body.isbn, new_quantity))
            connection.commit()
            cart = load_cart(cursor, user["user_id"])
    return cart


@router.delete("/items/{isbn}", status_code=204)
def remove_from_cart(isbn: str, user=Depends(require_customer)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.execute("DELETE FROM cart WHERE user_id = %s AND ISBN = %s",
                           (user["user_id"], isbn))
            deleted = cursor.rowcount
            connection.commit()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Book not in cart")
    return Response(status_code=204)
