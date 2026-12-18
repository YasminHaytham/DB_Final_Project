import { useEffect, useState } from "react";
import Page from "../components/Page.jsx";
import Table from "../components/Table.jsx";
import { api } from "../api.js";

export default function PastOrders() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/orders")
      .then((data) => setRows(data.items || []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <Page title="My past orders">
      {error && <p style={{ color: "red" }}>{error}</p>}

      <Table
        columns={[
          { key: "order_id", label: "Order no." },
          { key: "order_date", label: "Date", render: (row) => String(row.order_date).slice(0, 10) },
          { key: "ISBN", label: "ISBN" },
          { key: "title", label: "Book" },
          { key: "quantity", label: "Quantity" },
          { key: "unit_price", label: "Price", render: (row) => Number(row.unit_price).toFixed(2) },
          { key: "total_price", label: "Order total", render: (row) => Number(row.total_price).toFixed(2) },
        ]}
        rows={rows}
      />
    </Page>
  );
}

// The past orders screen loads the customer's orders from GET /orders.
//  The table shows each order's number and date, and for each book in it the ISBN,
//  title, quantity and the price paid, together with the total price of the order.
//  The newest orders are shown first.