// Admin API layer: add / find / modify books and the five reports.
//
// backend/API.md documents only GET /books/search (plus customer endpoints). Everything else here is an
// assumption, kept in the constants below so it can be changed in one place when the routers exist:
//   POST  /admin/books                 add a book              (fallback: POST /books)
//   PATCH /admin/books/{id}            change a book / stock   (fallback: PATCH /books/{id})
//   GET   /reports/sales?start=&end=   total books + total price in a period
//   GET   /reports/top-customers       top 5 customers, last 3 months
//   GET   /reports/top-books?category= top 3 books in a category
//   GET   /reports/book-orders?isbn=   how often a book was re-ordered from its publisher
//   GET   /reports/pending-orders      (shared with the Pending Orders page, see orders.js)
// Field names follow API.md's style (unit_price, quantity_available, authors[]); aliases are accepted on read.
import { api } from "./api.js";
import { CATEGORIES } from "./data/books.js";
import { isMissing, notReady } from "./orders.js";

export { CATEGORIES };

const ADD_BOOK_PATHS = ["/admin/books"];
const bookPaths = (id) => [`/admin/books/${id}`];

export function createAdminUser(fields) {
  return api("/admin/users", { method: "POST", body: fields });
}

const num = (value) => {
  const parsed = Number(value);
  return value == null || value === "" || !Number.isFinite(parsed) ? null : parsed;
};
const first = (...values) => values.find((value) => value != null && value !== "");

export const normalizeIsbn = (value) => value.replace(/[\s-]/g, "").toUpperCase();

export function normalizeBook(book) {
  return {
    id: first(book.id, book.book_id),
    isbn: String(first(book.isbn, "")),
    title: first(book.title, ""),
    authors: Array.isArray(book.authors) ? book.authors : book.author ? [book.author] : [],
    publisher: first(book.publisher, book.publisher_name, ""),
    year: num(first(book.publication_year, book.year)),
    price: num(first(book.unit_price, book.selling_price, book.price)),
    category: first(book.category, ""),
    quantity: num(first(book.quantity_available, book.quantity, book.stock)),
    threshold: num(first(book.threshold, book.threshold_quantity, book.min_quantity)),
  };
}

// Try each endpoint in turn; only "missing" answers (404/405/501) move on to the next one.
async function tryEach(attempts) {
  let last = notReady();
  for (const { path, options } of attempts) {
    try {
      return await api(path, options);
    } catch (error) {
      if (!isMissing(error)) throw error;
      last = error;
    }
  }
  throw last;
}

const rowsOf = (data) => {
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data)) return data;
  throw notReady(); // the placeholder routers answer {"status": "todo"}
};

// ---- books ----

export async function searchBooks(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (String(value ?? "").trim()) params.set(key, String(value).trim()); });
  return rowsOf(await api("/books/search?" + params)).map(normalizeBook);
}

export async function listPublishers() {
  const data = await api("/admin/publishers");
  return rowsOf(data).map((row) => typeof row === "string" ? row : first(row.name, row.publisher, "")).filter(Boolean);
}

export function addBook(fields) {
  return tryEach(ADD_BOOK_PATHS.map((path) => ({ path, options: { method: "POST", body: JSON.stringify(fields) } })));
}

export function updateBook(book, changes) {
  const id = first(book.id, book.isbn);
  return tryEach(bookPaths(id).map((path) => ({ path, options: { method: "PATCH", body: JSON.stringify(changes) } })));
}

// ---- reports ----

export async function fetchSalesReport({ start, end }) {
  const data = await api("/reports/sales?" + new URLSearchParams({ start_date: start, end_date: end }));
  const books = num(data?.number_of_books_sold);
  const total = num(data?.total_sales);
  if (books == null && total == null) throw notReady();
  return { books: books ?? 0, total: total ?? 0 };
}

export async function fetchTopCustomers() {
  return rowsOf(await api("/reports/top-customers")).map((row) => ({
    id: first(row.customer_id, row.id, row.username),
    name: first(row.name, row.customer_name, [row.first_name, row.last_name].filter(Boolean).join(" "), row.username, "Customer"),
    email: first(row.email, ""),
    total: num(first(row.total_purchase, row.total_purchases, row.total_spent, row.total_amount, row.total)),
  }));
}

export async function fetchTopBooks(category) {
  return rowsOf(await api("/reports/top-books?" + new URLSearchParams({ category }))).map((row) => ({
    id: first(row.book_id, row.id, row.isbn),
    isbn: first(row.isbn, ""),
    title: first(row.title, ""),
    copies: num(first(row.copies_sold, row.total_copies, row.quantity_sold, row.total_sold)),
  }));
}

export async function fetchPendingPublisherOrders() {
  return rowsOf(await api("/reports/pending-publisher-orders")).map((row) => ({
    id: row.order_id,
    isbn: row.isbn,
    quantity: num(row.quantity),
    createdAt: row.order_date,
  }));
}

export async function fetchBookOrderCount(isbn) {
  const data = await api("/reports/publisher-orders/count?" + new URLSearchParams({ isbn }));
  const count = num(first(data?.times_ordered, data?.order_count, data?.total_orders, data?.count));
  if (count == null) throw notReady();
  return { count, title: first(data?.title, "") };
}
