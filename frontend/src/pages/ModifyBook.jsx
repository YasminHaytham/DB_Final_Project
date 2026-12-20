import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import AuthorsField from "../components/AuthorsField.jsx";
import ScrollRegion from "../components/ScrollRegion.jsx";
import RequireSession from "../components/RequireSession.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { CATEGORIES, normalizeIsbn, searchBooks, updateBook } from "../admin.js";
import { fieldErrorsFromDetail } from "../auth.js";
import { formatMoney } from "../cart.js";
import { listPendingOrders, requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";
import "./Orders.css";
import "./Admin.css";

const EMPTY_FILTERS = { isbn: "", title: "", author: "", publisher: "", category: "" };
const SERVER_FIELDS = { publication_year: "year", unit_price: "price" };
const whole = (value) => /^\d+$/.test(String(value).trim());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const toEditor = (book) => ({
  title: book.title,
  authors: book.authors.length ? book.authors : [""],
  publisher: book.publisher,
  year: book.year == null ? "" : String(book.year),
  price: book.price == null ? "" : String(book.price),
  category: book.category,
  threshold: book.threshold == null ? "" : String(book.threshold),
});

// The search endpoint does not return year or threshold, so keep what we already know about them.
const mergeBook = (known, fresh) => ({ ...known, ...fresh, year: fresh.year ?? known.year, threshold: fresh.threshold ?? known.threshold, authors: fresh.authors.length ? fresh.authors : known.authors });

function ModifyBookView() {
  usePageTitle("Modify books");
  const { state } = useLocation();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selected, setSelected] = useState(null);
  const [editor, setEditor] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // stock form feedback: { kind: "ok" | "error", text }
  const [detailsMessage, setDetailsMessage] = useState(null);
  const [replenish, setReplenish] = useState(null); // { text }
  const [saving, setSaving] = useState(false);
  const [stockBusy, setStockBusy] = useState(false);
  const [setQty, setSetQty] = useState("");
  const [saleQty, setSaleQty] = useState("");
  const [stockErrors, setStockErrors] = useState({});
  const headingRef = useRef(null);

  const runSearch = useCallback(async (query) => {
    setSearching(true);
    setSearchError("");
    try {
      const books = await searchBooks(query);
      setResults(books);
      return books;
    } catch (error) {
      setResults(null);
      setSearchError(requestErrorMessage(error, "We couldn’t search the catalog."));
      return null;
    } finally {
      setSearching(false);
    }
  }, []);

  const choose = useCallback((book) => {
    setSelected(book);
    setEditor(toEditor(book));
    setErrors({});
    setStockErrors({});
    setMessage(null);
    setDetailsMessage(null);
    setReplenish(null);
    setSetQty("");
    setSaleQty("");
  }, []);

  useEffect(() => { if (selected?.isbn) headingRef.current?.focus(); }, [selected?.isbn]);

  // Coming from "Edit this book" on the Add Book page.
  useEffect(() => {
    if (!state?.isbn) return;
    setFilters((current) => ({ ...current, isbn: state.isbn }));
    runSearch({ isbn: state.isbn }).then((books) => { if (books?.length === 1) choose(books[0]); });
  }, [state?.isbn, runSearch, choose]);

  const submitSearch = (event) => {
    event.preventDefault();
    const query = { ...filters, isbn: normalizeIsbn(filters.isbn) };
    if (!Object.values(query).some((value) => value.trim())) {
      setResults(null);
      return setSearchError("Enter an ISBN, title, author or publisher, or choose a category.");
    }
    runSearch(query);
  };

  const refresh = async (book, edited = {}) => {
    try {
      const fresh = (await searchBooks({ isbn: book.isbn })).find((item) => item.isbn === book.isbn);
      if (!fresh) return book;
      const next = mergeBook({ ...book, ...edited }, fresh);
      setSelected(next);
      setEditor(toEditor(next));
      setResults((rows) => rows?.map((row) => (row.isbn === next.isbn ? next : row)) ?? rows);
      return next;
    } catch {
      return book;
    }
  };

  // ---- details ----

  const saveDetails = async (event) => {
    event.preventDefault();
    const found = {};
    const authors = [...new Set(editor.authors.map((author) => author.trim()).filter(Boolean))];
    if (!editor.title.trim()) found.title = "Enter the title.";
    if (authors.length === 0) found.authors = "Add at least one author.";
    if (!editor.publisher.trim()) found.publisher = "Enter the publisher.";
    if (editor.year.trim() && (!whole(editor.year) || Number(editor.year) < 1000 || Number(editor.year) > new Date().getFullYear() + 1)) found.year = "Enter a four-digit year.";
    if (!/^\d+(\.\d{1,2})?$/.test(editor.price.trim()) || Number(editor.price) <= 0) found.price = "Enter a price above zero, like 24.99.";
    if (!editor.category) found.category = "Choose a category.";
    if (editor.threshold.trim() && !whole(editor.threshold)) found.threshold = "Enter 0 or a whole number.";
    setErrors(found);
    setDetailsMessage(null);
    const firstInvalid = ["title", "authors", "publisher", "year", "price", "category", "threshold"].find((name) => found[name]);
    if (firstInvalid) return document.getElementById(firstInvalid === "authors" ? "edit-authors-0" : "edit-" + firstInvalid)?.focus();

    const changes = {};
    if (editor.title.trim() !== selected.title) changes.title = editor.title.trim();
    if (!same(authors, selected.authors)) changes.authors = authors;
    if (editor.publisher.trim() !== selected.publisher) changes.publisher = editor.publisher.trim();
    if (editor.year.trim() && Number(editor.year) !== selected.year) changes.publication_year = Number(editor.year);
    if (Number(editor.price) !== selected.price) changes.unit_price = Number(editor.price);
    if (editor.category !== selected.category) changes.category = editor.category;
    if (editor.threshold.trim() && Number(editor.threshold) !== selected.threshold) changes.threshold = Number(editor.threshold);
    if (Object.keys(changes).length === 0) return setDetailsMessage({ kind: "ok", text: "No changes to save." });

    setSaving(true);
    try {
      await updateBook(selected, changes);
      await refresh(selected, {
        title: editor.title.trim(), authors, publisher: editor.publisher.trim(), price: Number(editor.price), category: editor.category,
        ...(changes.publication_year ? { year: changes.publication_year } : {}), ...(changes.threshold != null ? { threshold: changes.threshold } : {}),
      });
      setDetailsMessage({ kind: "ok", text: "Book details saved." });
    } catch (error) {
      const fromServer = {};
      Object.entries(fieldErrorsFromDetail(error?.detail)).forEach(([key, text]) => { fromServer[SERVER_FIELDS[key] ?? key] = text; });
      setErrors(fromServer);
      setDetailsMessage({ kind: "error", text: requestErrorMessage(error, "We couldn’t save these changes.") });
    } finally {
      setSaving(false);
    }
  };

  // ---- stock ----

  const safePending = () => listPendingOrders().catch(() => null);

  const changeStock = async (target, summary) => {
    const before = selected.quantity;
    setStockBusy(true);
    setMessage(null);
    setReplenish(null);
    try {
      const pendingBefore = target < (before ?? Infinity) ? await safePending() : null;
      await updateBook(selected, { quantity_available: target });
      const next = await refresh(selected, { quantity: target });
      const after = next.quantity ?? target;
      setMessage({ kind: "ok", text: `${summary} Stock is now ${after}.` });
      setSetQty("");
      setSaleQty("");

      // After-update trigger: dropping from at/above the threshold to below it places a fixed-size publisher order.
      // Detect it from the data (a new pending order for this ISBN); fall back to the threshold arithmetic.
      if (after < (before ?? Infinity)) {
        const pendingAfter = await safePending();
        const created = pendingBefore && pendingAfter
          ? pendingAfter.filter((order) => order.isbn === next.isbn && !pendingBefore.some((old) => old.id === order.id))
          : [];
        const crossed = next.threshold != null && before != null && before >= next.threshold && after < next.threshold;
        const below = next.threshold == null ? "" : ` of ${next.threshold}`;
        if (created.length) {
          const order = created.sort((a, b) => Number(b.id) - Number(a.id))[0];
          setReplenish({ text: `Stock fell below the threshold${below}. Order ${order.id} for ${order.quantity ?? "a fixed number of"} copies was placed with the publisher automatically.` });
        } else if (crossed) {
          setReplenish({ text: `Stock fell below the threshold${below}, so a replenishment order should have been placed automatically.` });
        }
      }
    } catch (error) {
      // e.g. the before-update trigger refused a negative quantity, or the stock changed elsewhere
      setMessage({ kind: "error", text: requestErrorMessage(error, "We couldn’t update the stock.") });
      refresh(selected);
    } finally {
      setStockBusy(false);
    }
  };

  const submitSetQuantity = (event) => {
    event.preventDefault();
    if (!whole(setQty)) return setStockErrors({ set: "Enter 0 or more copies." });
    setStockErrors({});
    changeStock(Number(setQty), `Quantity set to ${Number(setQty)}.`);
  };

  const submitSale = (event) => {
    event.preventDefault();
    const sold = Number(saleQty);
    if (!whole(saleQty) || sold < 1) return setStockErrors({ sale: "Enter how many copies were sold (1 or more)." });
    if (sold > selected.quantity) return setStockErrors({ sale: `Only ${selected.quantity} in stock, so stock can’t go below zero.` });
    setStockErrors({});
    changeStock(selected.quantity - sold, `Recorded a sale of ${sold} ${sold === 1 ? "copy" : "copies"}.`);
  };

  const bind = (name) => ({
    id: "edit-" + name,
    value: editor[name],
    error: errors[name],
    onChange: (event) => setEditor((current) => ({ ...current, [name]: event.target.value })),
  });
  const bindFilter = (name) => ({
    id: "find-" + name,
    value: filters[name],
    onChange: (event) => setFilters((current) => ({ ...current, [name]: event.target.value })),
  });
  const categoryOptions = editor && editor.category && !CATEGORIES.includes(editor.category) ? [editor.category, ...CATEGORIES] : CATEGORIES;
  const unknownStock = selected?.quantity == null;

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={0} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Modify books</h1>
            <p className="oldleaf-orders-count body-3">Find a book, then update its details or stock.</p>
          </div>
          <nav className="oldleaf-orders-links body-6" aria-label="Related admin pages">
            <Link to="/admin/books/add">Add a book</Link>
            <Link to="/admin/orders">Pending orders</Link>
          </nav>
        </div>

        <section className="oldleaf-orders-card" aria-labelledby="find-heading">
          <h2 id="find-heading" className="oldleaf-orders-subtitle">Find a book</h2>
          <form className="oldleaf-admin-search" onSubmit={submitSearch} noValidate role="search">
            <AuthField {...bindFilter("isbn")} label="ISBN" autoComplete="off" />
            <AuthField {...bindFilter("title")} label="Title" autoComplete="off" />
            <AuthField {...bindFilter("author")} label="Author" autoComplete="off" />
            <AuthField {...bindFilter("publisher")} label="Publisher" autoComplete="off" />
            <AuthField {...bindFilter("category")} label="Category" options={[{ value: "", label: "Any category" }, ...CATEGORIES]} />
            <div className="oldleaf-admin-search-actions">
              <button className="oldleaf-button button-sm" type="submit" disabled={searching}>{searching ? "Searching…" : "Search"}</button>
              <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={() => { setFilters(EMPTY_FILTERS); setResults(null); setSearchError(""); }}>Clear</button>
            </div>
          </form>

          {searchError && <p className="oldleaf-alert body-6 oldleaf-admin-results" role="alert">{searchError}</p>}

          {results && (
            <div className="oldleaf-admin-results">
              {results.length === 0 ? (
                <p className="oldleaf-orders-lede body-3">No books match. Try fewer filters.</p>
              ) : (
                <ScrollRegion label="Search results">
                  <table className="oldleaf-orders-table oldleaf-orders-stacked" role="table">
                    <caption className="oldleaf-sr-only">{results.length} {results.length === 1 ? "book" : "books"} found</caption>
                    <thead role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="col" className="caption-3">Book</th>
                        <th role="columnheader" scope="col" className="caption-3">Category</th>
                        <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num">Price</th>
                        <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num">In stock</th>
                        <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num"><span className="oldleaf-sr-only">Action</span></th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {results.map((book) => (
                        <tr key={book.isbn} role="row">
                          <td role="cell" className="oldleaf-orders-lead">
                            <span className="body-6">{book.title}</span>
                            <span className="oldleaf-orders-isbn caption-5">ISBN {book.isbn}{book.authors.length ? ", " + book.authors.join(", ") : ""}</span>
                          </td>
                          <td className="body-6" role="cell" data-label="Category">{book.category || "—"}</td>
                          <td className="body-6 oldleaf-orders-num" role="cell" data-label="Price">{book.price == null ? "—" : formatMoney(book.price)}</td>
                          <td className="body-6 oldleaf-orders-num" role="cell" data-label="In stock">{book.quantity ?? "—"}</td>
                          <td className="oldleaf-orders-num oldleaf-orders-rowaction" role="cell">
                            <button className="oldleaf-button oldleaf-button-secondary oldleaf-button-small button-sm" type="button" disabled={selected?.isbn === book.isbn} onClick={() => choose(book)}>
                              {selected?.isbn === book.isbn ? "Editing" : "Edit"}<span className="oldleaf-sr-only"> {book.title}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollRegion>
              )}
            </div>
          )}
        </section>

        {selected && editor && (
          <div className="oldleaf-admin-editor">
            <section className="oldleaf-orders-card" aria-labelledby="edit-heading">
              <h2 id="edit-heading" className="oldleaf-orders-subtitle" tabIndex={-1} ref={headingRef}>Edit “{selected.title}”</h2>
              <p className="oldleaf-orders-lede body-6">ISBN {selected.isbn}</p>
              {detailsMessage && <p className={detailsMessage.kind === "ok" ? "oldleaf-notice body-6" : "oldleaf-alert body-6"} role={detailsMessage.kind === "ok" ? "status" : "alert"}>{detailsMessage.text}</p>}
              <form className="oldleaf-form oldleaf-form-grid" onSubmit={saveDetails} noValidate>
                <div className="oldleaf-form-full"><AuthField {...bind("title")} label="Title" autoComplete="off" /></div>
                <div className="oldleaf-form-full"><AuthorsField id="edit-authors" value={editor.authors} onChange={(authors) => setEditor((current) => ({ ...current, authors }))} error={errors.authors} /></div>
                <div className="oldleaf-form-full"><AuthField {...bind("publisher")} label="Publisher" autoComplete="off" /></div>
                <AuthField {...bind("category")} label="Category" options={categoryOptions} />
                <AuthField {...bind("price")} label="Selling price" inputMode="decimal" autoComplete="off" />
                <AuthField {...bind("year")} label="Publication year" inputMode="numeric" maxLength={4} autoComplete="off" hint={selected.year == null ? "Leave blank to keep the current year." : undefined} />
                <AuthField {...bind("threshold")} label="Stock threshold" inputMode="numeric" autoComplete="off" hint={selected.threshold == null ? "Leave blank to keep the current threshold." : undefined} />
                <div className="oldleaf-form-full">
                  <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={saving}>{saving ? "Saving…" : "Save details"}</button>
                </div>
              </form>
            </section>

            <div className="oldleaf-admin-stack">
              <section className="oldleaf-orders-card" aria-labelledby="stock-heading">
                <h2 id="stock-heading" className="oldleaf-orders-subtitle">Stock</h2>
                <dl className="oldleaf-admin-stockline">
                  <div><dt className="body-6">In stock</dt><dd className="title-1">{selected.quantity ?? "—"}</dd></div>
                  <div><dt className="body-6">Threshold</dt><dd className="title-1">{selected.threshold ?? "—"}</dd></div>
                </dl>

                {message && <p className={message.kind === "ok" ? "oldleaf-notice body-6" : "oldleaf-alert body-6"} role={message.kind === "ok" ? "status" : "alert"}>{message.text}</p>}
                {replenish && (
                  <p className="oldleaf-admin-replenish body-6" role="status">{replenish.text} <Link to="/admin/orders">View pending orders</Link></p>
                )}

                <form className="oldleaf-admin-inline" onSubmit={submitSale} noValidate>
                  <AuthField id="stock-sale" label="Copies sold" inputMode="numeric" autoComplete="off" value={saleQty} error={stockErrors.sale} onChange={(event) => setSaleQty(event.target.value)} />
                  <button className="oldleaf-button oldleaf-button-secondary button-sm" type="submit" disabled={stockBusy || unknownStock}>Record sale</button>
                </form>
                <form className="oldleaf-admin-inline" onSubmit={submitSetQuantity} noValidate>
                  <AuthField id="stock-set" label="New total in stock" inputMode="numeric" autoComplete="off" value={setQty} error={stockErrors.set} onChange={(event) => setSetQty(event.target.value)} />
                  <button className="oldleaf-button oldleaf-button-secondary button-sm" type="submit" disabled={stockBusy}>Set quantity</button>
                </form>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ModifyBook() {
  return <RequireSession role="admin"><ModifyBookView /></RequireSession>;
}
