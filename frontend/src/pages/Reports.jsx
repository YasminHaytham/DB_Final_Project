import { useEffect, useState } from "react";
import Page from "../components/Page.jsx";
import FormField from "../components/FormField.jsx";
import Table from "../components/Table.jsx";
import { api } from "../api.js";
import { CATEGORIES } from "../data/books.js";

export default function Reports() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [sales, setSales] = useState(null);

  const [customers, setCustomers] = useState([]);

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [topBooks, setTopBooks] = useState([]);

  const [error, setError] = useState("");

  useEffect(() => {
    api("/reports/top-customers")
      .then((data) => setCustomers(data.items || []))
      .catch((err) => setError(err.message));
  }, []);

  async function showSales(event) {
    event.preventDefault();
    setError("");
    try {
      const data = await api("/reports/sales?start=" + start + "&end=" + end);
      setSales(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function showTopBooks(event) {
    event.preventDefault();
    setError("");
    try {
      const data = await api("/reports/top-books?category=" + category);
      setTopBooks(data.items || []);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Page title="Reports">
      {error && <p style={{ color: "red" }}>{error}</p>}

      <h2>Total sales in a period</h2>
      <form onSubmit={showSales}>
        <FormField label="Start date" name="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
        <FormField label="End date" name="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} required />
        <button type="submit">Show</button>
      </form>
      {sales && (
        <p>
          Books sold: {sales.number_of_books_sold || 0}
          <br />
          Total price: {Number(sales.total_sales || 0).toFixed(2)}
        </p>
      )}

      <h2>Top 5 customers (last 3 months)</h2>
      <Table
        columns={[
          { key: "first_name", label: "First name" },
          { key: "last_name", label: "Last name" },
          { key: "total_purchase", label: "Total purchases", render: (row) => Number(row.total_purchase).toFixed(2) },
        ]}
        rows={customers}
      />

      <h2>Top 3 selling books in a category</h2>
      <form onSubmit={showTopBooks}>
        <label htmlFor="category">Category </label>
        <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button type="submit">Show</button>
      </form>
      <Table
        columns={[
          { key: "ISBN", label: "ISBN" },
          { key: "title", label: "Book" },
          { key: "copies_sold", label: "Copies sold" },
        ]}
        rows={topBooks}
      />
    </Page>
  );
}
// The reports screen is for admins only. For the total sales, the admin picks a start and an end date,
//  and the screen shows the number of books sold and the total price in that period (GET /reports/sales). 
// The top 5 customers of the last 3 months are shown automatically, ranked by total purchases (GET /reports/top-customers).
//  For the top selling books, the admin chooses a category and the screen shows the 3 books with the most copies sold in it (GET /reports/top-books).