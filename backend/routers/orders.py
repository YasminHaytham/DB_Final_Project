from fastapi import APIRouter
from decimal import Decimal
from contextlib import closing
from db import get_db
from schemas import OrderHistoryResponse

router = APIRouter(prefix="/orders", tags=["orders"])

@router.get("/past_orders", response_model=OrderHistoryResponse)
def fetch_order_history(user_id: int):
    query = """
        SELECT
            co.order_id,
            co.order_date,
            bo.ISBN AS isbn,
            b.title,
            bo.quantity,
            bo.unit_price
        FROM customer_order co
        JOIN book_order bo ON co.order_id = bo.order_id
        JOIN book b ON bo.ISBN = b.ISBN
        WHERE co.user_id = %s
        ORDER BY co.order_date DESC, co.order_id DESC
    """

    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.execute(query, (user_id,))
            rows = cursor.fetchall()

    orders ={}
    for row in rows:
        order_id = row["order_id"]
        if order_id not in orders:
            orders[order_id] = {
                "order_id": order_id,
                "created_at": row["order_date"],
                "total": Decimal(0),
                "books": []
            }
        line_total = Decimal(row["quantity"]) * Decimal(row["unit_price"])
        orders[order_id]["total"] += line_total
        orders[order_id]["books"].append({
            "isbn": row["isbn"],
            "title": row["title"],
            "quantity": row["quantity"],
            "unit_price": Decimal(row["unit_price"]),
            "line_total": line_total
        })
    return {
        "items": list(orders.values()),
        "count": len(orders)
    }