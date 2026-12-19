from contextlib import closing
from datetime import date

from fastapi import APIRouter, Depends, HTTPException

from db import get_db
from schemas import BookCategory
from security import require_admin

router = APIRouter(prefix="/reports", tags=["reports"])

@router.get("/sales")
def sales_report(start_date: date, end_date: date, admin=Depends(require_admin)):
    if start_date > end_date:
        raise HTTPException(400, "start_date must not be after end_date")
    sql = """
        SELECT COALESCE(SUM(bo.quantity), 0) AS number_of_books_sold,
               COALESCE(SUM(bo.quantity * bo.unit_price), 0) AS total_sales
        FROM customer_order co
        JOIN book_order bo ON co.order_id = bo.order_id
        WHERE co.order_date >= %s
          AND co.order_date < DATE_ADD(%s, INTERVAL 1 DAY)
    """
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(sql, (start_date, end_date))
        row = cur.fetchone()
    return {"start_date": start_date, "end_date": end_date, **row}

@router.get("/top-customers")
def top_customers(admin=Depends(require_admin)):
    sql = """
        SELECT u.user_id, u.first_name, u.last_name,
               SUM(bo.quantity * bo.unit_price) AS total_purchase
        FROM `user` u
        JOIN customer_order co ON u.user_id = co.user_id
        JOIN book_order bo ON co.order_id = bo.order_id
        WHERE co.order_date >= DATE_SUB(CURDATE(), INTERVAL 3 MONTH)
          AND co.order_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        GROUP BY u.user_id, u.first_name, u.last_name
        ORDER BY total_purchase DESC
        LIMIT 5
    """
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    return {"items": rows, "count": len(rows)}

@router.get("/top-books")
def top_books(category: BookCategory, admin=Depends(require_admin)):
    sql = """
        SELECT b.ISBN AS isbn, b.title, SUM(bo.quantity) AS copies_sold
        FROM book_order bo
        JOIN book b ON b.ISBN = bo.ISBN
        WHERE b.category = %s
        GROUP BY b.ISBN, b.title
        ORDER BY copies_sold DESC
        LIMIT 3
    """
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(sql, (category.value,))
        rows = cur.fetchall()
    return {"category": category, "items": rows, "count": len(rows)}


@router.get("/publisher-orders/count")
def publisher_order_count(isbn: str, admin=Depends(require_admin)):
    sql = """
        SELECT b.ISBN AS isbn, b.title, COUNT(po.order_id) AS times_ordered
        FROM book b
        LEFT JOIN publisher_order po ON po.ISBN = b.ISBN
        WHERE b.ISBN = %s
        GROUP BY b.ISBN, b.title
    """
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(sql, (isbn,))
        row = cur.fetchone()
    if not row:
        raise HTTPException(404, "Book not found")
    return row

@router.get("/pending-publisher-orders")
def pending_publisher_orders(admin=Depends(require_admin)):
    sql = """
        SELECT order_id, ISBN AS isbn, quantity, order_date
        FROM publisher_order
        WHERE `status` = 'Pending'
        ORDER BY order_date
    """
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    return {"items": rows, "count": len(rows)}