import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoArrowBack } from "react-icons/io5";
import AuthField from "../components/AuthField.jsx";
import BookCoverArt from "../components/BookCoverArt.jsx";
import RequireSession from "../components/RequireSession.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { dropExpiredSession } from "../auth.js";
import { formatMoney, loadCart, resetCartAfterCheckout } from "../cart.js";
import { checkout, formatDate, normalizeReceipt, requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";
import "./Orders.css";

const FALLBACK_BOOK = { id: "fallback", cover: "#161616", accent: "#b8a58a", motif: "leaf" };
const digitsOf = (value) => value.replace(/\D/g, "");
const formatCard = (value) => digitsOf(value).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const formatExpiry = (value) => {
  const digits = digitsOf(value).slice(0, 4);
  return digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
};

function luhnValid(number) {
  let sum = 0;
  let double = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (double) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function validate({ card, expiry, cvv }) {
  const errors = {};
  const number = digitsOf(card);
  if (!number) errors.card = "Enter your card number.";
  else if (number.length < 13 || number.length > 19 || !luhnValid(number)) errors.card = "That card number doesn’t look right. Check the digits.";

  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!expiry) errors.expiry = "Enter the expiry date.";
  else if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) errors.expiry = "Use the format MM/YY, like 08/28.";
  else {
    const now = new Date();
    const year = 2000 + Number(match[2]);
    const month = Number(match[1]);
    if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) errors.expiry = "This card has expired.";
  }

  if (!cvv) errors.cvv = "Enter the security code.";
  else if (!/^\d{3,4}$/.test(cvv)) errors.cvv = "Use the 3 or 4 digits on your card.";
  return errors;
}

function SummaryLine({ title, quantity, lineTotal, book }) {
  return (
    <li className="oldleaf-orders-line">
      <span className="oldleaf-orders-thumb" aria-hidden="true"><BookCoverArt book={book ?? FALLBACK_BOOK} /></span>
      <span className="oldleaf-orders-line-copy">
        <span className="body-6">{title}</span>
        <span className="caption-5">Qty {quantity}</span>
      </span>
      <span className="body-6">{lineTotal == null ? "—" : formatMoney(lineTotal)}</span>
    </li>
  );
}

function CheckoutView() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(() => Number(localStorage.getItem("cart_count") || 0));
  const [values, setValues] = useState({ card: "", expiry: "", cvv: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [receipt, setReceipt] = useState(null);
  usePageTitle(receipt ? "Order placed" : "Checkout");

  useEffect(() => {
    let active = true;
    loadCart().then((next) => {
      if (!active) return;
      setCart(next);
      setCartCount(next.count);
    });
    return () => { active = false; };
  }, []);

  const bind = (name, format = (value) => value) => ({
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: format(event.target.value) })),
  });

  const placeOrder = async (event) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError("");
    const first = ["card", "expiry", "cvv"].find((name) => found[name]);
    if (first) return document.getElementById("checkout-" + first)?.focus();

    const [month, year] = values.expiry.split("/");
    setPlacing(true);
    try {
      const data = await checkout({ cardNumber: digitsOf(values.card), expiryMonth: Number(month), expiryYear: 2000 + Number(year), cvv: values.cvv });
      const order = normalizeReceipt(data);
      if (order.books.length === 0) {
        order.books = cart.items.map((item) => ({ bookId: item.book_id, title: item.title, quantity: item.quantity, unitPrice: item.unit_price, lineTotal: item.line_total, book: item.book }));
      }
      resetCartAfterCheckout();
      setCartCount(0);
      setValues({ card: "", expiry: "", cvv: "" }); // never keep card details around
      setReceipt({ ...order, total: order.total ?? cart.total });
    } catch (error) {
      if (error?.status === 401) {
        dropExpiredSession();
        return navigate("/login", { replace: true, state: { from: "/checkout", notice: "Your session expired. Log in to finish checking out." } });
      }
      setFormError(requestErrorMessage(error, "We couldn’t place your order. Try again."));
      if (error?.status === 409) loadCart().then((next) => { setCart(next); setCartCount(next.count); }); // stock changed
      setPlacing(false);
    }
  };

  const items = cart?.items ?? [];

  if (receipt) {
    return (
      <main className="oldleaf-page">
        <StoreHeader cartCount={cartCount} />
        <div className="oldleaf-content oldleaf-orders-content">
          <section className="oldleaf-orders-card oldleaf-orders-receipt" aria-labelledby="receipt-title">
            <h1 id="receipt-title" className="oldleaf-orders-title">Order placed</h1>
            <p className="oldleaf-orders-lede body-3">Thank you. Your order has been placed.</p>
            <dl className="oldleaf-orders-facts">
              {receipt.id != null && <div><dt className="caption-5">Order number</dt><dd className="body-3">{receipt.id}</dd></div>}
              {receipt.createdAt && <div><dt className="caption-5">Placed on</dt><dd className="body-3">{formatDate(receipt.createdAt, true)}</dd></div>}
              <div><dt className="caption-5">Total</dt><dd className="body-3">{receipt.total == null ? "—" : formatMoney(receipt.total)}</dd></div>
            </dl>
            <ul className="oldleaf-orders-lines" aria-label="Books in this order">
              {receipt.books.map((line) => <SummaryLine key={line.bookId} title={line.title} quantity={line.quantity} lineTotal={line.lineTotal} book={line.book} />)}
            </ul>
            <div className="oldleaf-orders-actions">
              <Link className="oldleaf-button button-sm" to="/orders">View past orders</Link>
              <Link className="oldleaf-button oldleaf-button-secondary button-sm" to="/">Continue browsing</Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={cartCount} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <h1 className="oldleaf-orders-title">Checkout</h1>
          <Link className="oldleaf-orders-back body-6" to="/cart"><IoArrowBack aria-hidden="true" /> Back to cart</Link>
        </div>

        {!cart ? (
          <LoadingRows label="Loading your cart" />
        ) : items.length === 0 ? (
          <section className="oldleaf-orders-card" aria-labelledby="checkout-empty-title">
            <h2 id="checkout-empty-title" className="oldleaf-orders-subtitle">Your cart is empty</h2>
            <p className="oldleaf-orders-lede body-3">Add a few books before you check out.</p>
            <Link className="oldleaf-button button-sm" to="/">Browse books</Link>
          </section>
        ) : (
          <div className="oldleaf-orders-layout">
            <section className="oldleaf-orders-card" aria-labelledby="payment-title">
              <h2 id="payment-title" className="oldleaf-orders-subtitle">Payment</h2>
              {formError && <p className="oldleaf-alert body-6" role="alert">{formError}</p>}
              <form id="checkout-form" className="oldleaf-form" onSubmit={placeOrder} noValidate>
                <AuthField id="checkout-card" label="Card number" inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" {...bind("card", formatCard)} />
                <div className="oldleaf-orders-pair">
                  <AuthField id="checkout-expiry" label="Expiry date" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" {...bind("expiry", formatExpiry)} />
                  <AuthField id="checkout-cvv" label="Security code" inputMode="numeric" autoComplete="cc-csc" maxLength={4} placeholder="CVV" {...bind("cvv", (value) => digitsOf(value).slice(0, 4))} />
                </div>
              </form>
            </section>

            <aside className="oldleaf-orders-card oldleaf-orders-summary" aria-labelledby="checkout-summary-title">
              <h2 id="checkout-summary-title" className="oldleaf-orders-subtitle">Order summary</h2>
              <ul className="oldleaf-orders-lines" aria-label="Books in your cart">
                {items.map((item) => <SummaryLine key={item.book_id} title={item.title} quantity={item.quantity} lineTotal={item.line_total} book={item.book} />)}
              </ul>
              <dl className="oldleaf-orders-totals">
                <div><dt className="body-6">Books</dt><dd className="body-6">{cart.count}</dd></div>
                <div className="oldleaf-orders-grand"><dt className="title-3">Total</dt><dd className="title-1">{cart.total == null ? "—" : formatMoney(cart.total)}</dd></div>
              </dl>
              <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" form="checkout-form" disabled={placing}>{placing ? "Placing order…" : "Place order"}</button>
              <p className="oldleaf-orders-note caption-5">The store confirms prices and stock when you place the order.</p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function Checkout() {
  return <RequireSession role="customer"><CheckoutView /></RequireSession>;
}

// The customer enters a credit card number and its expiry date and presses Pay. The screen sends them to POST /checkout.
//  The server checks the card information, creates the order, deducts the purchased quantities from the stock and empties 
// the cart in one transaction. If it succeeds, the screen shows the order number and a link to the past orders.
//  If the card is invalid, the server's message is shown and nothing is changed.