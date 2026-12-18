import calendar
from contextlib import closing
from datetime import date
from decimal import Decimal

import pymysql
from fastapi import APIRouter, Depends, HTTPException

from db import get_db
from schemas import OrderHistoryResponse, CheckoutRequest, CheckoutResponse
from security import current_user

router = APIRouter(prefix="/orders", tags=["orders"])
checkout_router = APIRouter(tags=["orders"])

def load_orders(cursor, user_id, order_id=None):
    sql = """
        SELECT co.order_id, co.order_date, bo.ISBN AS isbn,
               b.title, bo.quantity, bo.unit_price
        FROM customer_order co
        JOIN book_order bo ON co.order_id = bo.order_id
        JOIN book b ON bo.ISBN = b.ISBN
        WHERE co.user_id = %s
    """
    params = [user_id]
    if order_id is not None:
        sql += " AND co.order_id = %s"
        params.append(order_id)
    sql += " ORDER BY co.order_date DESC, co.order_id DESC"

    cursor.execute(sql, params)
    rows = cursor.fetchall()

    orders = {}
    for row in rows:
        oid = row["order_id"]
        if oid not in orders:
            orders[oid] = {"order_id": oid, "created_at": row["order_date"],
                           "total": Decimal(0), "books": []}
        line_total = Decimal(row["quantity"]) * Decimal(row["unit_price"])
        orders[oid]["total"] += line_total
        orders[oid]["books"].append({
            "isbn": row["isbn"], "title": row["title"],
            "quantity": row["quantity"],
            "unit_price": Decimal(row["unit_price"]),
            "line_total": line_total})
    return list(orders.values())


@router.get("/past_orders", response_model=OrderHistoryResponse)
def fetch_order_history(user=Depends(current_user)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        orders = load_orders(cur, user["user_id"])
    return {"items": orders, "count": len(orders)}


@checkout_router.post("/checkout", response_model=CheckoutResponse, status_code=201)
def checkout (body: CheckoutRequest, user=Depends(current_user)):
    last_day = calendar.monthrange(body.expiry_year, body.expiry_month)[1]
    expiry= date(body.expiry_year, body.expiry_month, last_day)
    with closing(get_db()) as conn, conn.cursor() as cur:
        try:
            cur.callproc("checkout", (user["user_id"], body.card_number, expiry, 0))
            cur.execute( "SELECT @_checkout_3 AS order_id")
            order_id = cur.fetchone()["order_id"]
        except pymysql.err.operationalerror as e:
            msg = e.args[1]
            if "negative" in msg.lower():
                raise HTTPException(status_code=409, detail="Insufficient stock for one or more items in your cart")
            raise HTTPException(status_code=400, detail= msg)
        order = load_orders(cur, user["user_id"], order_id)[0]
    return {"order_id": order["order_id"], "created_at": order["created_at"], "total": order["total"], "items": order["books"]}