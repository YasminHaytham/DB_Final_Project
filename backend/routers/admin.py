from contextlib import closing
import pymysql
from fastapi import APIRouter, Depends, HTTPException

from db import get_db
from schemas import AdminUserCreateRequest, ProfileResponse, BookCreateRequest, BookResponse, BookUpdateRequest, PublisherOrderListResponse, PublisherOrderCreateRequest, PublisherOrderResponse
from security import hash_password, require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/users", response_model=ProfileResponse, status_code=201)
def create_user(body: AdminUserCreateRequest, admin=Depends(require_admin)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        try:
            cur.execute(
                "INSERT INTO `user` (username, password_hashed, email, first_name, "
                "last_name, phone, shipping_address, `role`) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
                (body.username, hash_password(body.password), body.email, body.first_name,
                 body.last_name, body.phone, body.shipping_address, body.role.value),
            )
            user_id = cur.lastrowid
            conn.commit()
        except pymysql.err.IntegrityError as e:
            conn.rollback()
            if e.args[0] == 1062:
                if "username" in str(e.args[1]).lower():
                    raise HTTPException(409, "Username already exists")
                raise HTTPException(409, "Email already exists")
            raise HTTPException(400, "Invalid user data")
        cur.execute(
            "SELECT user_id AS id, username, email, first_name, last_name, phone, "
            "shipping_address, `role` FROM `user` WHERE user_id = %s", (user_id,)
        )
        return cur.fetchone()


@router.get("/publishers")
def list_publishers(admin=Depends(require_admin)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute("SELECT `name` FROM publisher ORDER BY `name`")
        return {"items": [row["name"] for row in cur.fetchall()]}


@router.post("/books", response_model=BookResponse, status_code=201)
def add_book(body: BookCreateRequest, admin=Depends(require_admin)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        try:
            # publisher: reuse it if it exists, otherwise create it
            cur.execute("SELECT publisher_id FROM publisher WHERE `name` = %s", (body.publisher,))
            row = cur.fetchone()
            if row:
                publisher_id = row["publisher_id"]
            else:
                phones = list(dict.fromkeys(phone.strip() for phone in body.publisher_phones if phone.strip()))
                if not body.publisher_address or not phones:
                    raise HTTPException(422, "A new publisher needs an address and at least one phone number")
                cur.execute("INSERT INTO publisher (`name`, address) VALUES (%s, %s)",
                            (body.publisher, body.publisher_address.strip()))
                publisher_id = cur.lastrowid
                cur.executemany("INSERT INTO publisher_phone (publisher_id, phone_number) VALUES (%s, %s)",
                                [(publisher_id, phone) for phone in phones])

            cur.execute(
                "INSERT INTO book (ISBN, title, category, price, quantity, "
                "publication_year, threshold, publisher_id) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
                (body.isbn, body.title, body.category.value, body.unit_price,
                 body.quantity, body.publication_year, body.threshold, publisher_id))

            for name in body.authors:
                cur.execute("SELECT author_id FROM author WHERE `name` = %s", (name,))
                row = cur.fetchone()
                if row:
                    author_id = row["author_id"]
                else:
                    cur.execute("INSERT INTO author (`name`) VALUES (%s)", (name,))
                    author_id = cur.lastrowid
                cur.execute("INSERT IGNORE INTO book_author (ISBN, author_id) VALUES (%s, %s)",
                            (body.isbn, author_id))
            conn.commit()
        except pymysql.err.IntegrityError as e:
            conn.rollback()
            if e.args[0] == 1062:
                raise HTTPException(409, "A book with this ISBN already exists")
            raise HTTPException(400, "Invalid book data")

    return {"isbn": body.isbn, "title": body.title, "category": body.category,
            "authors": body.authors, "publisher": body.publisher,
            "publication_year": body.publication_year, "unit_price": body.unit_price,
            "quantity_available": body.quantity, "threshold": body.threshold,
            "available": body.quantity > 0}


def load_book(cur, isbn):
    cur.execute(
        "SELECT b.ISBN AS isbn, b.title, b.category, b.price AS unit_price, "
        "b.quantity AS quantity_available, b.threshold, b.publication_year, p.`name` AS publisher "
        "FROM book b JOIN publisher p ON p.publisher_id = b.publisher_id "
        "WHERE b.ISBN = %s", (isbn,))
    book = cur.fetchone()
    if not book:
        raise HTTPException(404, "Book not found")
    cur.execute(
        "SELECT a.`name` FROM author a JOIN book_author ba ON ba.author_id = a.author_id "
        "WHERE ba.ISBN = %s ORDER BY a.`name`", (isbn,))
    book["authors"] = [r["name"] for r in cur.fetchall()]
    book["available"] = book["quantity_available"] > 0
    return book

FIELD_TO_COLUMN = {"title": "title", "category": "category",
                   "publication_year": "publication_year", "unit_price": "price",
                   "quantity": "quantity", "threshold": "threshold"}

@router.patch("/books/{isbn}", response_model=BookResponse)
def modify_book(isbn: str, body: BookUpdateRequest, admin=Depends(require_admin)):
    changes = body.model_dump(exclude_unset=True, mode="json")
    if not changes:
        raise HTTPException(400, "No fields to update")
    assignments = ", ".join(f"{FIELD_TO_COLUMN[f]} = %s" for f in changes)

    with closing(get_db()) as conn, conn.cursor() as cur:
        try:
            cur.execute(f"UPDATE book SET {assignments} WHERE ISBN = %s",
                        (*changes.values(), isbn))
            conn.commit()
        except pymysql.err.OperationalError as e:      # raised by triggers (SQLSTATE 45000)
            raise HTTPException(400, e.args[1])
        except pymysql.err.IntegrityError:             # a CHECK constraint failed
            raise HTTPException(400, "Invalid book data")
        return load_book(cur, isbn)                    # also gives 404 if the ISBN doesn't exist

PUB_ORDER_SELECT = (
    "SELECT po.order_id, po.ISBN AS isbn, b.title, po.quantity, po.`status`, "
    "po.order_date, po.user_id AS ordered_by "
    "FROM publisher_order po JOIN book b ON b.ISBN = po.ISBN "
)

def load_publisher_order(cur, order_id):
    cur.execute(PUB_ORDER_SELECT + "WHERE po.order_id = %s", (order_id,))
    row = cur.fetchone()
    if not row:
        raise HTTPException(404, "Publisher order not found")
    return row

@router.get("/publisher-orders", response_model=PublisherOrderListResponse)
def list_publisher_orders(status: str = "Pending", admin=Depends(require_admin)):
    if status not in ("Pending", "Confirmed"):
        raise HTTPException(400, "status must be Pending or Confirmed")
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute(PUB_ORDER_SELECT + "WHERE po.`status` = %s ORDER BY po.order_date DESC", (status,))
        rows = cur.fetchall()
    return {"items": rows, "count": len(rows)}

@router.post("/publisher-orders", response_model=PublisherOrderResponse, status_code=201)
def place_publisher_order(body: PublisherOrderCreateRequest, admin=Depends(require_admin)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        try:
            cur.execute("INSERT INTO publisher_order (ISBN, quantity, user_id) VALUES (%s, %s, %s)",
                        (body.isbn, body.quantity, admin["user_id"]))
            conn.commit()
        except pymysql.err.IntegrityError as e:
            if e.args[0] == 1452:                       # foreign key: ISBN doesn't exist
                raise HTTPException(404, "Book not found")
            raise HTTPException(400, "Invalid order data")
        return load_publisher_order(cur, cur.lastrowid)

@router.patch("/publisher-orders/{order_id}/confirm", response_model=PublisherOrderResponse)
def confirm_publisher_order(order_id: int, admin=Depends(require_admin)):
    with closing(get_db()) as conn, conn.cursor() as cur:
        cur.execute("UPDATE publisher_order SET `status` = 'Confirmed' "
                    "WHERE order_id = %s AND `status` = 'Pending'", (order_id,))
        if cur.rowcount == 0:
            order = load_publisher_order(cur, order_id)          # 404 if it doesn't exist
            raise HTTPException(409, "Order is already confirmed")
        conn.commit()
        return load_publisher_order(cur, order_id)
