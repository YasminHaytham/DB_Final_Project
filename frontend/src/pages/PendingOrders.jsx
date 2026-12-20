import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ScrollRegion from "../components/ScrollRegion.jsx";
import RequireSession from "../components/RequireSession.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { confirmOrder, formatDate, listPendingOrders, requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Orders.css";

function PendingOrdersView() {
  usePageTitle("Pending orders");
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [armedId, setArmedId] = useState(null); // order waiting for the second click
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null); // { kind: "ok" | "error", text }

  const load = useCallback(async () => {
    setError("");
    try {
      setOrders(await listPendingOrders());
    } catch (failure) {
      setError(requestErrorMessage(failure, "We couldn’t load the pending orders."));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const confirm = async (order) => {
    setBusyId(order.id);
    setMessage(null);
    try {
      await confirmOrder(order.id);
      setMessage({ kind: "ok", text: `Order ${order.id} confirmed. The ordered quantity is added to the book’s stock.` });
      setArmedId(null);
      await load(); // the list always comes from the server, never from our guess
    } catch (failure) {
      setMessage({ kind: "error", text: requestErrorMessage(failure, `We couldn’t confirm order ${order.id}.`) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={0} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Pending orders</h1>
            <p className="oldleaf-orders-count body-3">Orders are placed automatically when a book’s stock falls below its threshold. Confirm each one once the publisher’s copies arrive.</p>
          </div>
          <nav className="oldleaf-orders-links body-6" aria-label="Related admin pages">
            <Link to="/admin/books/modify">Modify books</Link>
            <Link to="/reports">Reports</Link>
          </nav>
        </div>

        {message && <p className={message.kind === "ok" ? "oldleaf-notice body-6" : "oldleaf-alert body-6"} role={message.kind === "ok" ? "status" : "alert"}>{message.text}</p>}

        {error ? (
          <div className="oldleaf-orders-card" role="alert">
            <p className="oldleaf-orders-lede body-3">{error}</p>
            <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={load}>Try again</button>
          </div>
        ) : !orders ? (
          <LoadingRows label="Loading pending orders" />
        ) : orders.length === 0 ? (
          <section className="oldleaf-orders-card" aria-labelledby="no-pending-title">
            <h2 id="no-pending-title" className="oldleaf-orders-subtitle">Nothing to confirm</h2>
            <p className="oldleaf-orders-lede body-3">Every publisher order has been received.</p>
          </section>
        ) : (
          <div className="oldleaf-orders-card oldleaf-orders-tablecard">
            <ScrollRegion label="Unconfirmed publisher orders">
              <table className="oldleaf-orders-table oldleaf-orders-stacked" role="table">
                <caption className="oldleaf-sr-only">Unconfirmed publisher orders</caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="caption-3">Order</th>
                    <th role="columnheader" scope="col" className="caption-3">Book</th>
                    <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num">Quantity</th>
                    <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num">Ordered on</th>
                    <th role="columnheader" scope="col" className="caption-3 oldleaf-orders-num"><span className="oldleaf-sr-only">Action</span></th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {orders.map((order) => {
                    const busy = busyId === order.id;
                    const armed = armedId === order.id;
                    return (
                      <tr key={order.id} role="row">
                        <td className="body-6" role="cell" data-label="Order">{order.id}</td>
                        <td role="cell" className="oldleaf-orders-lead">
                          {order.title && <span className="body-6">{order.title}</span>}
                          {order.isbn && <span className="oldleaf-orders-isbn caption-5">ISBN {order.isbn}</span>}
                          {!order.title && !order.isbn && <span className="body-6">—</span>}
                        </td>
                        <td className="body-6 oldleaf-orders-num" role="cell" data-label="Quantity">{order.quantity ?? "—"}</td>
                        <td className="body-6 oldleaf-orders-num" role="cell" data-label="Ordered on">{formatDate(order.createdAt) || "—"}</td>
                        <td className="oldleaf-orders-num oldleaf-orders-rowaction" role="cell">
                          {armed ? (
                            <>
                              <button className="oldleaf-button oldleaf-button-small button-sm" type="button" disabled={busy} onClick={() => confirm(order)}>{busy ? "Adding to stock…" : order.quantity != null ? `Add ${order.quantity} copies to stock` : "Add to stock"}</button>
                              <button className="oldleaf-button oldleaf-button-secondary oldleaf-button-small button-sm" type="button" disabled={busy} onClick={() => setArmedId(null)}>Cancel</button>
                            </>
                          ) : (
                            <button className="oldleaf-button oldleaf-button-secondary oldleaf-button-small button-sm" type="button" onClick={() => setArmedId(order.id)}>
                              Confirm order<span className="oldleaf-sr-only"> {order.id}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollRegion>
          </div>
        )}
      </div>
    </main>
  );
}

export default function PendingOrders() {
  return <RequireSession role="admin"><PendingOrdersView /></RequireSession>;
}
