// Cart store used by the Cart, Search and BookDetails pages.
//
// Signed-in customers use the server cart described in backend/API.md
// (GET /cart, POST /cart/items, DELETE /cart/items/{isbn}).
// When there is no session, or the cart endpoints are not implemented yet
// (the router currently returns {"status": "todo"}), the cart is kept in
// localStorage so the UI keeps working. Either way `cart_count`, which the
// header badge reads, is kept in sync.
import { api } from "./api.js";
import { BOOKS } from "./data/books.js";

const ITEMS_KEY = "cart_items";
const COUNT_KEY = "cart_count";
const CURRENCY = "USD"; // API.md does not name a currency; change here if needed.

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY });
const round2 = (value) => Math.round(value * 100) / 100;

export const formatMoney = (value) => (value == null ? null : money.format(value));
export const isSignedIn = () => Boolean(localStorage.getItem("auth_token"));

// The catalog still holds "{{price}}" placeholders, so anything without digits is "unknown", not 0.
function parsePrice(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const match = String(value ?? "").replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

const findBook = (id) => BOOKS.find((book) => book.isbn === id || String(book.id) === String(id)) ?? null;

export function cartErrorMessage(error) {
  if (error?.status === 409) return "There aren’t enough copies in stock for that quantity.";
  if (error?.status === 404) return "That book is no longer available.";
  if (error?.status === 401) return "Your session has expired. Log in again to update your cart.";
  if (error?.code === "stock") return error.message;
  return "We couldn’t update your cart. Try again.";
}

// ---- local cart (guest / backend not ready) ----

function readLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(ITEMS_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((i) => (i?.isbn || Number.isInteger(i?.book_id)) && i.quantity > 0) : [];
  } catch {
    return [];
  }
}

const writeLocal = (items) => localStorage.setItem(ITEMS_KEY, JSON.stringify(items));

// ---- normalised cart view ----

function finish(items, source, serverTotal) {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const allPriced = items.every((item) => item.line_total != null);
  const total = serverTotal ?? (allPriced ? round2(items.reduce((sum, item) => sum + item.line_total, 0)) : null);
  localStorage.setItem(COUNT_KEY, String(count));
  return { items, count, total, source };
}

function localView() {
  const items = readLocal().map(({ book_id, isbn, quantity, book: savedBook }) => {
    const book = savedBook ?? findBook(isbn ?? book_id);
    const unit_price = book ? parsePrice(book.sellingPrice) : null;
    return {
      book_id,
      isbn: isbn ?? book?.isbn,
      title: book?.title ?? `Book #${book_id}`,
      authors: book?.authors ?? [],
      quantity,
      unit_price,
      line_total: unit_price == null ? null : round2(unit_price * quantity),
      max: book?.quantityAvailable ?? null,
      book,
    };
  });
  return finish(items, "local");
}

function apiView(data) {
  const items = data.items.map((item) => {
    const book = findBook(item.isbn);
    return {
      isbn: item.isbn,
      book_id: item.isbn,
      title: item.title,
      authors: book?.authors ?? [],
      quantity: item.quantity,
      unit_price: parsePrice(item.unit_price),
      line_total: parsePrice(item.line_total),
      max: null, // GET /cart does not return stock; the server answers 409 when exceeded.
      book,
    };
  });
  return finish(items, "api", parsePrice(data.total));
}

// ---- mode detection ----

let probe = { token: null, api: false };

export async function loadCart() {
  const token = localStorage.getItem("auth_token");
  if (token) {
    try {
      const data = await api("/cart");
      if (Array.isArray(data?.items)) {
        probe = { token, api: true };
        return apiView(data);
      }
    } catch { /* fall back to the local cart */ }
  }
  probe = { token, api: false };
  return localView();
}

async function usingApi() {
  const token = localStorage.getItem("auth_token");
  if (!token) return false;
  if (probe.token !== token) await loadCart();
  return probe.api;
}

// ---- actions (each resolves to the refreshed cart view) ----

export async function addToCart(book, quantity = 1) {
  const book_id = Number(book.id);
  const isbn = book.isbn;
  if (await usingApi()) {
    return apiView(await api("/cart/items", { method: "POST", body: { isbn, quantity } }));
  }
  const items = readLocal();
  const existing = items.find((item) => item.isbn === isbn || item.book_id === book_id);
  const next = (existing?.quantity ?? 0) + quantity;
  if (book.quantityAvailable != null && next > book.quantityAvailable) {
    throw Object.assign(new Error("There aren’t enough copies in stock for that quantity."), { code: "stock" });
  }
  if (existing) existing.quantity = next;
  else items.push({ isbn, book_id, quantity, book });
  writeLocal(items);
  return localView();
}

export async function setQuantity(item, quantity) {
  const target = Math.max(1, quantity);
  if (await usingApi()) {
    const diff = target - item.quantity;
    if (diff > 0) {
      return apiView(await api("/cart/items", { method: "POST", body: { isbn: item.isbn ?? item.book_id, quantity: diff } }));
    }
    if (diff < 0) {
      // API.md has no "set quantity" endpoint: POST only adds, so lower a quantity by re-adding.
      await api(`/cart/items/${encodeURIComponent(item.isbn ?? item.book_id)}`, { method: "DELETE" });
      try {
        return apiView(await api("/cart/items", { method: "POST", body: { isbn: item.isbn ?? item.book_id, quantity: target } }));
      } catch (error) {
        await api("/cart/items", { method: "POST", body: { isbn: item.isbn ?? item.book_id, quantity: item.quantity } }).catch(() => {});
        throw error;
      }
    }
    return loadCart();
  }
  if (item.max != null && target > item.max) {
    throw Object.assign(new Error(`Only ${item.max} in stock.`), { code: "stock" });
  }
  writeLocal(readLocal().map((entry) => ((entry.isbn ?? entry.book_id) === (item.isbn ?? item.book_id) ? { ...entry, quantity: target } : entry)));
  return localView();
}

export async function removeFromCart(item) {
  if (await usingApi()) {
    await api(`/cart/items/${encodeURIComponent(item.isbn ?? item.book_id)}`, { method: "DELETE" });
    return loadCart();
  }
  writeLocal(readLocal().filter((entry) => (entry.isbn ?? entry.book_id) !== (item.isbn ?? item.book_id)));
  return localView();
}

// After a customer logs in, move books added as a guest into their account cart.
// If the cart endpoints are not implemented yet, the guest cart simply stays local.
export async function mergeGuestCart() {
  const guest = readLocal();
  if (guest.length === 0 || !(await usingApi())) return;
  for (const { book_id, isbn, quantity } of guest) {
    try {
      const bookIsbn = isbn ?? findBook(book_id)?.isbn;
      if (bookIsbn) await api("/cart/items", { method: "POST", body: { isbn: bookIsbn, quantity } });
    } catch { /* skip books the server rejects (stock, missing) */ }
  }
  writeLocal([]);
  await loadCart();
}

// The server empties its cart during POST /checkout; mirror that locally and refresh the header count.
export function resetCartAfterCheckout() {
  writeLocal([]);
  localStorage.setItem(COUNT_KEY, "0");
}
