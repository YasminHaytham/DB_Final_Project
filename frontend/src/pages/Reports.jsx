import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import ScrollRegion from "../components/ScrollRegion.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import RequireSession from "../components/RequireSession.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { CATEGORIES, fetchBookOrderCount, fetchPendingPublisherOrders, fetchSalesReport, fetchTopBooks, fetchTopCustomers, normalizeIsbn, searchBooks } from "../admin.js";
import { formatMoney } from "../cart.js";
import { formatDate, listPendingOrders, requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";
import "./Orders.css";
import "./Admin.css";

const isoDay = (date) => date.toISOString().slice(0, 10);
const money = (value) => (value == null ? "—" : formatMoney(value));
const looksLikeIsbn = (value) => /^(\d{9}[\dX]|\d{13})$/.test(normalizeIsbn(value));

function useReport(fetcher) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  const run = useCallback(async (...args) => {
    setState({ status: "loading", data: null, error: "" });
    try {
      setState({ status: "done", data: await fetcher(...args), error: "" });
    } catch (error) {
      setState({ status: "error", data: null, error: requestErrorMessage(error, "We couldn’t run this report.") });
    }
  }, [fetcher]);
  return [state, run];
}

// Runs once, the first time the tab is opened (for reports that need no input).
function useAutoRun(active, state, run) {
  useEffect(() => { if (active && state.status === "idle") run(); }, [active, state.status, run]);
}

function Status({ state, retry, children }) {
  if (state.status === "loading") return <LoadingRows label="Running report" rows={2} />;
  if (state.status === "error") {
    return (
      <div role="alert">
        <p className="oldleaf-alert body-6">{state.error}</p>
        {retry && <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={retry}>Try again</button>}
      </div>
    );
  }
  return state.status === "done" ? children : null;
}

function Panel({ id, title, description, active, children }) {
  return (
    <section className="oldleaf-orders-card" id={"report-" + id} role="tabpanel" aria-labelledby={"tab-" + id} hidden={!active}>
      <h2 className="oldleaf-orders-subtitle">{title}</h2>
      <p className="oldleaf-orders-lede body-6">{description}</p>
      {children}
    </section>
  );
}

function RankTable({ caption, head, rows }) {
  return (
    <ScrollRegion label={caption}>
      <table className="oldleaf-orders-table">
        <caption className="oldleaf-sr-only">{caption}</caption>
        <thead><tr>{head.map(([label, numeric], index) => <th key={index} scope="col" className={numeric ? "caption-3 oldleaf-orders-num" : "caption-3"}>{label}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </ScrollRegion>
  );
}

// ---- 6a. Total sales in a period ----
function SalesPanel({ active }) {
  const [state, run] = useReport(fetchSalesReport);
  const [range, setRange] = useState(() => ({ start: isoDay(new Date(Date.now() - 30 * 86400000)), end: isoDay(new Date()) }));
  const [error, setError] = useState("");
  const submit = (event) => {
    event.preventDefault();
    if (!range.start || !range.end) return setError("Choose both a start and an end date.");
    if (range.start > range.end) return setError("The start date must be on or before the end date.");
    setError("");
    run(range);
  };
  return (
    <Panel id="sales" title="Total sales in a period" description="Books sold and total revenue between two dates." active={active}>
      <form className="oldleaf-admin-controls" onSubmit={submit} noValidate>
        <AuthField id="sales-start" label="Start date" type="date" value={range.start} onChange={(event) => setRange((current) => ({ ...current, start: event.target.value }))} />
        <AuthField id="sales-end" label="End date" type="date" value={range.end} onChange={(event) => setRange((current) => ({ ...current, end: event.target.value }))} />
        <button className="oldleaf-button button-sm" type="submit" disabled={state.status === "loading"}>Run report</button>
      </form>
      {error && <p className="oldleaf-alert body-6" role="alert">{error}</p>}
      <Status state={state} retry={() => run(range)}>
        {state.data && (
          <dl className="oldleaf-orders-totals oldleaf-admin-summary">
            <div><dt className="body-6">Books sold</dt><dd className="body-3">{state.data.books}</dd></div>
            <div><dt className="body-6">Total sales</dt><dd className="body-3">{money(state.data.total)}</dd></div>
            <div><dt className="body-6">Period</dt><dd className="body-6">{formatDate(range.start)} to {formatDate(range.end)}</dd></div>
          </dl>
        )}
      </Status>
    </Panel>
  );
}

// ---- 6b. Top 5 customers (last 3 months) ----
function CustomersPanel({ active }) {
  const [state, run] = useReport(fetchTopCustomers);
  useAutoRun(active, state, run);
  return (
    <Panel id="customers" title="Top 5 customers" description="Customers ranked by total purchases over the last 3 months." active={active}>
      <Status state={state} retry={run}>
        {state.data && (state.data.length === 0 ? <p className="oldleaf-orders-lede body-3">No purchases in the last 3 months.</p> : (
          <RankTable caption="Top customers by purchase total" head={[["Rank"], ["Customer"], ["Total purchases", true]]} rows={state.data.slice(0, 5).map((row, index) => (
            <tr key={row.id ?? index}>
              <td className="body-6">{index + 1}</td>
              <td><span className="body-6">{row.name}</span>{row.email && <span className="oldleaf-orders-isbn caption-5">{row.email}</span>}</td>
              <td className="body-6 oldleaf-orders-num">{money(row.total)}</td>
            </tr>
          ))} />
        ))}
      </Status>
    </Panel>
  );
}

// ---- 6c. Top 3 selling books in a category ----
function TopBooksPanel({ active }) {
  const [state, run] = useReport(fetchTopBooks);
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const submit = (event) => {
    event.preventDefault();
    if (!category) return setError("Choose a category.");
    setError("");
    run(category);
  };
  return (
    <Panel id="top-books" title="Top 3 selling books" description="Books in a category ranked by copies sold." active={active}>
      <form className="oldleaf-admin-controls" onSubmit={submit} noValidate>
        <AuthField id="top-category" label="Category" value={category} options={[{ value: "", label: "Choose a category" }, ...CATEGORIES]} onChange={(event) => setCategory(event.target.value)} />
        <button className="oldleaf-button button-sm" type="submit" disabled={state.status === "loading"}>Run report</button>
      </form>
      {error && <p className="oldleaf-alert body-6" role="alert">{error}</p>}
      <Status state={state} retry={() => run(category)}>
        {state.data && (state.data.length === 0 ? <p className="oldleaf-orders-lede body-3">No sales in this category yet.</p> : (
          <RankTable caption={"Top selling books in " + category} head={[["Rank"], ["Book"], ["Copies sold", true]]} rows={state.data.slice(0, 3).map((row, index) => (
            <tr key={row.id ?? index}>
              <td className="body-6">{index + 1}</td>
              <td><span className="body-6">{row.title}</span>{row.isbn && <span className="oldleaf-orders-isbn caption-5">ISBN {row.isbn}</span>}</td>
              <td className="body-6 oldleaf-orders-num">{row.copies ?? "—"}</td>
            </tr>
          ))} />
        ))}
      </Status>
    </Panel>
  );
}

// ---- 6d. How many times a book has been ordered from its publisher ----
function BookPicker({ picked, onPick }) {
  const [term, setTerm] = useState("");
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const lookUp = async (event) => {
    event.preventDefault();
    const text = term.trim();
    setMatches([]);
    if (!text) return setError("Enter an ISBN or part of a title.");
    setError("");
    setBusy(true);
    let books = [];
    try {
      books = await searchBooks(looksLikeIsbn(text) ? { isbn: normalizeIsbn(text) } : { title: text });
    } catch (failure) {
      if (!looksLikeIsbn(text)) setError(requestErrorMessage(failure, "We couldn’t search the catalog."));
    }
    setBusy(false);
    if (books.length === 1) return onPick({ isbn: books[0].isbn, title: books[0].title });
    if (books.length > 1) return setMatches(books);
    if (looksLikeIsbn(text)) return onPick({ isbn: normalizeIsbn(text), title: "" }); // lookup unavailable or no match: use the ISBN as typed
    if (!error) setError("No book found with that title.");
  };

  return (
    <div>
      <form className="oldleaf-admin-controls" onSubmit={lookUp} noValidate>
        <AuthField id="order-book" label="ISBN or title" value={term} autoComplete="off" onChange={(event) => setTerm(event.target.value)} />
        <button className="oldleaf-button oldleaf-button-secondary button-sm" type="submit" disabled={busy}>{busy ? "Looking up…" : "Look up"}</button>
      </form>
      {error && <p className="oldleaf-alert body-6" role="alert">{error}</p>}
      {matches.length > 0 && (
        <ul className="oldleaf-admin-picks" aria-label="Matching books">
          {matches.map((book) => (
            <li key={book.isbn}>
              <button type="button" onClick={() => { onPick({ isbn: book.isbn, title: book.title }); setMatches([]); }}>
                <span className="body-6">{book.title}</span><span className="caption-5">ISBN {book.isbn}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {picked && <p className="oldleaf-admin-chosen body-6" role="status">Selected: {picked.title ? picked.title + ", " : ""}ISBN {picked.isbn}</p>}
    </div>
  );
}

function BookOrdersPanel({ active }) {
  const [state, run] = useReport(fetchBookOrderCount);
  const [picked, setPicked] = useState(null);
  return (
    <Panel id="book-orders" title="Times a book was ordered" description="How often a replenishment order was placed with the publisher for one book." active={active}>
      <BookPicker picked={picked} onPick={setPicked} />
      <div className="oldleaf-orders-actions">
        <button className="oldleaf-button button-sm" type="button" disabled={!picked || state.status === "loading"} onClick={() => run(picked.isbn)}>Run report</button>
      </div>
      <Status state={state} retry={() => picked && run(picked.isbn)}>
        {state.data && (
          <p className="oldleaf-admin-result body-3">
            {state.data.count} {state.data.count === 1 ? "replenishment order has" : "replenishment orders have"} been placed for {state.data.title || picked?.title || "this book"} (ISBN {picked?.isbn}).
          </p>
        )}
      </Status>
    </Panel>
  );
}

// ---- 6e. Pending publisher orders ----
function PendingPanel({ active }) {
  const [state, run] = useReport(fetchPendingPublisherOrders);
  useAutoRun(active, state, run);
  return (
    <Panel id="pending" title="Pending publisher orders" description="Replenishment orders that haven’t been confirmed yet." active={active}>
      <div className="oldleaf-admin-actions">
        <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={run} disabled={state.status === "loading"}>Refresh</button>
        <Link className="body-6" to="/admin/orders">Confirm received orders</Link>
      </div>
      <Status state={state} retry={run}>
        {state.data && (state.data.length === 0 ? <p className="oldleaf-orders-lede body-3">Every publisher order has been confirmed.</p> : (
          <RankTable caption="Unconfirmed publisher orders" head={[["Order ID"], ["Book ISBN"], ["Quantity", true], ["Ordered on", true]]} rows={state.data.map((order) => (
            <tr key={order.id}>
              <td className="body-6">{order.id}</td>
              <td><span className="body-6">{order.isbn ?? "—"}</span>{order.title && <span className="oldleaf-orders-isbn caption-5">{order.title}</span>}</td>
              <td className="body-6 oldleaf-orders-num">{order.quantity ?? "—"}</td>
              <td className="body-6 oldleaf-orders-num">{formatDate(order.createdAt) || "—"}</td>
            </tr>
          ))} />
        ))}
      </Status>
    </Panel>
  );
}

const TABS = [
  { id: "sales", label: "Sales in a period", Panel: SalesPanel },
  { id: "customers", label: "Top customers", Panel: CustomersPanel },
  { id: "top-books", label: "Top books", Panel: TopBooksPanel },
  { id: "book-orders", label: "Book order count", Panel: BookOrdersPanel },
  { id: "pending", label: "Pending orders", Panel: PendingPanel },
];

function ReportsView() {
  usePageTitle("Reports");
  const [active, setActive] = useState(TABS[0].id);
  const tabRefs = useRef({});

  const onKeyDown = (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(TABS.findIndex((tab) => tab.id === active) + step + TABS.length) % TABS.length].id;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={0} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Reports</h1>
            <p className="oldleaf-orders-count body-3">Sales, customers and publisher orders.</p>
          </div>
          <nav className="oldleaf-orders-links body-6" aria-label="Related admin pages">
            <Link to="/admin/books/modify">Modify books</Link>
            <Link to="/admin/orders">Pending orders</Link>
          </nav>
        </div>

        <div className="oldleaf-admin-tabs" role="tablist" aria-label="Reports" onKeyDown={onKeyDown}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              id={"tab-" + tab.id}
              ref={(node) => { tabRefs.current[tab.id] = node; }}
              className={active === tab.id ? "oldleaf-category button-sm active" : "oldleaf-category button-sm"}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              aria-controls={"report-" + tab.id}
              tabIndex={active === tab.id ? 0 : -1}
              onClick={() => setActive(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {TABS.map(({ id, Panel: Report }) => <Report key={id} active={active === id} />)}
      </div>
    </main>
  );
}

export default function Reports() {
  return <RequireSession role="admin"><ReportsView /></RequireSession>;
}
// The reports screen is for admins only. For the total sales, the admin picks a start and an end date,
//  and the screen shows the number of books sold and the total price in that period (GET /reports/sales). 
// The top 5 customers of the last 3 months are shown automatically, ranked by total purchases (GET /reports/top-customers).
//  For the top selling books, the admin chooses a category and the screen shows the 3 books with the most copies sold in it (GET /reports/top-books).
