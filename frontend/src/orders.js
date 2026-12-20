// Order endpoints used by Checkout, Past Orders and the admin Pending Orders page.
//
// Documented in backend/API.md: POST /checkout, GET /orders.
// NOT documented (backend/routers/admin.py and reports.py are empty stubs): publisher-order endpoints.
// The paths for those are listed in the two arrays below so they can be changed in one place.
import { api } from "./api.js";

const PENDING_LIST_PATHS = ["/admin/orders?status=pending", "/reports/pending-orders"];
const confirmAttempts = (id) => [
  { path: `/admin/orders/${id}/confirm`, options: { method: "POST" } },
  { path: `/admin/orders/${id}`, options: { method: "PATCH", body: JSON.stringify({ status: "Confirmed" }) } },
];

const num = (value) => {
  const parsed = Number(value);
  return value == null || value === "" || !Number.isFinite(parsed) ? null : parsed;
};
const round2 = (value) => Math.round(value * 100) / 100;
const realIsbn = (value) => (typeof value === "string" && value && !value.includes("{{") ? value : null);
export const notReady = () => Object.assign(new Error("Endpoint not available"), { code: "not_ready" });
export const isMissing = (error) => error?.code === "not_ready" || error?.status === 404 || error?.status === 405 || error?.status === 501;

export function formatDate(value, withTime = false) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", ...(withTime ? { timeStyle: "short" } : {}) }).format(date);
}

// ---- error text ----

export function requestErrorMessage(error, fallback = "Something went wrong. Try again.") {
  if (error?.status == null && error?.code !== "not_ready") return "We couldn’t reach the server. Check your connection and that the API is running.";
  if (isMissing(error)) return "The server doesn’t support this yet. Try again later.";
  if (error.status === 401) return "Your session has expired. Log in again.";
  if (error.status === 403) return "Your account isn’t allowed to do that.";
  // 400/409/422: the server (or a database trigger behind it) says what was rejected, so show its words.
  if (typeof error.detail === "string" && error.detail) return error.detail;
  if (error.status === 409) return "That conflicts with the current stock or order status. Refresh the page and try again.";
  if (error.status === 422) return "Some details are invalid. Check the highlighted fields and try again.";
  return fallback;
}

// ---- customer ----

export function checkout({ cardNumber, expiryMonth, expiryYear, cvv }) {
  return api("/checkout", {
    method: "POST",
    body: JSON.stringify({ card_number: cardNumber, expiry_month: expiryMonth, expiry_year: expiryYear, cvv }),
  });
}

function normalizeLine(line) {
  const quantity = num(line.quantity) ?? 1;
  const unitPrice = num(line.unit_price);
  return {
    bookId: line.book_id,
    title: line.title ?? line.name ?? `Book #${line.book_id}`,
    isbn: realIsbn(line.isbn),
    quantity,
    unitPrice,
    lineTotal: num(line.line_total) ?? (unitPrice == null ? null : round2(unitPrice * quantity)),
  };
}

export function normalizeReceipt(data) {
  return {
    id: data.order_id ?? data.id,
    createdAt: data.created_at ?? data.order_date,
    total: num(data.total ?? data.total_price),
    books: (data.items ?? data.books ?? []).map(normalizeLine),
  };
}

export async function listOrders() {
  const data = await api("/orders");
  if (!Array.isArray(data?.items)) throw notReady(); // placeholder router answers {"status": "todo"}
  return data.items.map(normalizeReceipt);
}

// ---- admin: publisher (replenishment) orders ----

function normalizePending(order) {
  return {
    id: order.order_id ?? order.id,
    isbn: realIsbn(order.isbn ?? order.book_isbn),
    title: order.title ?? order.book_title ?? null,
    quantity: num(order.quantity ?? order.ordered_quantity ?? order.order_quantity),
    createdAt: order.created_at ?? order.order_date ?? order.ordered_at,
    status: order.status ?? "Pending",
  };
}

export async function listPendingOrders() {
  for (const path of PENDING_LIST_PATHS) {
    try {
      const data = await api(path);
      const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : null;
      if (rows) return rows.map(normalizePending).filter((order) => String(order.status).toLowerCase() !== "confirmed");
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
  throw notReady();
}

// Confirming moves the order to "Confirmed"; the database adds the ordered quantity to the book's stock.
export async function confirmOrder(id) {
  let last = notReady();
  for (const { path, options } of confirmAttempts(id)) {
    try {
      return await api(path, options);
    } catch (error) {
      if (!isMissing(error)) throw error;
      last = error;
    }
  }
  throw last;
}
