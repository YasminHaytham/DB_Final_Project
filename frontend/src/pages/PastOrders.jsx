import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ScrollRegion from "../components/ScrollRegion.jsx";
import RequireSession from "../components/RequireSession.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { dropExpiredSession } from "../auth.js";
import { formatMoney } from "../cart.js";
import { formatDate, listOrders, requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Orders.css";

const money = (value) => (value == null ? "—" : formatMoney(value));

function OrderCard({ order }) {
  const copies = order.books.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <article className="oldleaf-orders-card oldleaf-orders-past" aria-labelledby={"order-" + order.id}>
      <header className="oldleaf-orders-past-head">
        <div>
          <h2 id={"order-" + order.id} className="oldleaf-orders-subtitle">Order {order.id}</h2>
          <p className="oldleaf-orders-date body-6">
            {formatDate(order.createdAt, true)}{order.createdAt ? ", " : ""}{copies} {copies === 1 ? "book" : "books"}
          </p>
        </div>
        <p className="oldleaf-orders-past-total title-1"><span className="oldleaf-sr-only">Total </span>{money(order.total)}</p>
      </header>
      <ScrollRegion label={"Books in order " + order.id}>
        <table className="oldleaf-orders-table">
          <caption className="oldleaf-sr-only">Books in order {order.id}</caption>
          <thead>
            <tr><th scope="col" className="caption-3">Book</th><th scope="col" className="caption-3 oldleaf-orders-num">Qty</th><th scope="col" className="caption-3 oldleaf-orders-num">Price</th><th scope="col" className="caption-3 oldleaf-orders-num">Total</th></tr>
          </thead>
          <tbody>
            {order.books.map((line, index) => (
              <tr key={line.bookId ?? index}>
                <td>
                  <Link className="oldleaf-orders-booklink body-6" to={"/books/" + line.bookId}>{line.title}</Link>
                  {line.isbn && <span className="oldleaf-orders-isbn caption-5">ISBN {line.isbn}</span>}
                </td>
                <td className="body-6 oldleaf-orders-num">{line.quantity}</td>
                <td className="body-6 oldleaf-orders-num">{money(line.unitPrice)}</td>
                <td className="body-6 oldleaf-orders-num">{money(line.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
    </article>
  );
}

function PastOrdersView() {
  usePageTitle("Past orders");
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    setOrders(null);
    try {
      setOrders(await listOrders());
    } catch (failure) {
      if (failure?.status === 401) {
        dropExpiredSession();
        return navigate("/login", { replace: true, state: { from: "/orders", notice: "Your session expired. Log in to see your orders." } });
      }
      setError(requestErrorMessage(failure, "We couldn’t load your orders."));
    }
  }, [navigate]);

  useEffect(() => { load(); }, [load]);

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={Number(localStorage.getItem("cart_count") || 0)} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Past orders</h1>
            {orders && orders.length > 0 && <p className="oldleaf-orders-count body-3">{orders.length} {orders.length === 1 ? "order" : "orders"}</p>}
          </div>
        </div>

        {error ? (
          <div className="oldleaf-orders-card" role="alert">
            <p className="oldleaf-orders-lede body-3">{error}</p>
            <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={load}>Try again</button>
          </div>
        ) : !orders ? (
          <LoadingRows label="Loading your orders" />
        ) : orders.length === 0 ? (
          <section className="oldleaf-orders-card" aria-labelledby="no-orders-title">
            <h2 id="no-orders-title" className="oldleaf-orders-subtitle">No orders yet</h2>
            <p className="oldleaf-orders-lede body-3">Orders you place will appear here.</p>
            <Link className="oldleaf-button button-sm" to="/">Browse books</Link>
          </section>
        ) : (
          <div className="oldleaf-orders-stack">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>
        )}
      </div>
    </main>
  );
}

export default function PastOrders() {
  return <RequireSession role="customer"><PastOrdersView /></RequireSession>;
}

// The past orders screen loads the customer's orders from GET /orders.
//  The table shows each order's number and date, and for each book in it the ISBN,
//  title, quantity and the price paid, together with the total price of the order.
//  The newest orders are shown first.