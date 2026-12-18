import { useState } from "react";
import { Link } from "react-router-dom";
import Page from "../components/Page.jsx";
import FormField from "../components/FormField.jsx";
import { api } from "../api.js";

export default function Checkout() {
  const [card, setCard] = useState({ card_number: "", expiry_date: "" });
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState(null);

  function handleChange(event) {
    setCard({ ...card, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const [y, m] = card.expiry_date.split("-");
      const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, "0");
      const data = await api("/checkout", { method: "POST", body: { ...card, expiry_date: y + "-" + m + "-" + lastDay } });
      localStorage.setItem("cart_count", "0");
      setOrderId(data.order_id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (orderId !== null) {
    return (
      <Page title="Order placed">
        <p>Your payment was accepted. Your order number is {orderId}.</p>
        <Link to="/orders">View my orders</Link>
      </Page>
    );
  }

  return (
    <Page title="Checkout">
      <form onSubmit={handleSubmit}>
        <FormField label="Credit card number" name="card_number" value={card.card_number} onChange={handleChange} required />
       <FormField label="Expiry (month)" name="expiry_date" type="month" value={card.expiry_date} onChange={handleChange} required />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit">Pay</button>
      </form>
    </Page>
  );
}

// The customer enters a credit card number and its expiry date and presses Pay. The screen sends them to POST /checkout.
//  The server checks the card information, creates the order, deducts the purchased quantities from the stock and empties 
// the cart in one transaction. If it succeeds, the screen shows the order number and a link to the past orders.
//  If the card is invalid, the server's message is shown and nothing is changed.