from contextlib import closing


from fastapi import APIRouter, Query
from db import get_db
from schemas import BookSearchResponse

router = APIRouter(prefix="/books", tags=["books"])

@router.get("/search", response_model=BookSearchResponse)
def search_books(
    isbn: str | None = None,
    title: str | None =  None,
    category: str | None = None,
    author: str | None = None,
    publisher: str | None = None,
):
    query = """
        SELECT
            b.ISBN AS isbn,
            b.title,
            b.category,
            b.publication_year,
            b.price AS unit_price,
            b.quantity AS quantity_available,
            b.threshold AS threshold,
            p.name AS publisher,
            a.name AS author_name
        FROM book b
        JOIN publisher p ON b.publisher_id = p.publisher_id
        LEFT JOIN book_author ba ON b.ISBN = ba.ISBN
        LEFT JOIN author a ON ba.author_id = a.author_id
        WHERE 1 = 1
    """

    params = []

    if isbn:
        query += " AND b.ISBN = %s"
        params.append(isbn)

    if title:
        query += " AND b.title LIKE %s"
        params.append(f"%{title}%")
    if category:
        query += " AND b.category = %s"
        params.append(category)
    if publisher:
        query += " AND p.name LIKE %s"
        params.append(f"%{publisher}%")
    if author:
        query += """
            AND EXISTS (
                SELECT 1
                FROM book_author ba2
                JOIN author a2 ON ba2.author_id = a2.author_id
                WHERE ba2.ISBN = b.ISBN AND a2.name LIKE %s
            )
        """
        params.append(f"%{author}%")
    query += " ORDER BY b.title, b.ISBN, a.name"
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.execute(query, params)
            rows = cursor.fetchall()
    books= {}

    for row in rows:
        book_isbn = row["isbn"]
        if book_isbn not in books:
            books[book_isbn] = {
                "isbn": book_isbn,
                "title": row["title"],
                "category": row["category"],
                "publication_year": row["publication_year"],
                "unit_price": row["unit_price"],
                "quantity_available": row["quantity_available"],
                "threshold": row["threshold"],
                "publisher": row["publisher"],
                "authors": [],
                "available": row["quantity_available"] > 0,
            }
        if row["author_name"]:
            books[book_isbn]["authors"].append(row["author_name"])

    items = list(books.values())
    return {"items": items, "count": len(items)}
