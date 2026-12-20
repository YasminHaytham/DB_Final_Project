import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoAdd, IoArrowBack, IoRemove, IoTrashOutline } from "react-icons/io5";
import BookCoverArt from "../components/BookCoverArt.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { cartErrorMessage, formatMoney, isSignedIn, loadCart, removeFromCart, setQuantity } from "../cart.js";
import usePageTitle from "../usePageTitle.js";
import "./Cart.css";

// Used when a cart line has no matching catalog entry, so the row still gets a cover.
const FALLBACK_BOOK = { id: "fallback", cover: "#161616", accent: "#b8a58a", motif: "leaf" };
const pluralBooks = (count) => `${count} ${count === 1 ? "book" : "books"}`;
const NO_PRICE = "—";

function CartItem({ item, busy, onQuantity, onRemove }) {
  const atMax = item.max != null && item.quantity >= item.max;
  return (
    <li className="oldleaf-cartpage-item" aria-busy={busy}>
      <Link className="oldleaf-cartpage-cover" to={"/books/" + item.book_id} aria-label={"View details for " + item.title}>
        <BookCoverArt book={item.book ?? FALLBACK_BOOK} />
      </Link>

      <div className="oldleaf-cartpage-info">
        <Link className="oldleaf-cartpage-title" to={"/books/" + item.book_id}>{item.title}</Link>
        {item.authors.length > 0 && <p className="oldleaf-cartpage-author body-6">By {item.authors.join(", ")}</p>}
        <p className="oldleaf-cartpage-unit body-6">
          {item.unit_price == null ? "Price to be confirmed" : formatMoney(item.unit_price) + " each"}
        </p>
        {atMax && <p className="oldleaf-cartpage-stock caption-5">Only {item.max} in stock</p>}
        <button className="oldleaf-cartpage-remove body-6" type="button" disabled={busy} onClick={() => onRemove(item)}>
          <IoTrashOutline aria-hidden="true" /> Remove<span className="oldleaf-sr-only"> {item.title} from cart</span>
        </button>
      </div>

      <div className="oldleaf-cartpage-qty" role="group" aria-label={"Quantity for " + item.title}>
        <button type="button" aria-label={"Decrease quantity of " + item.title} disabled={busy || item.quantity <= 1} onClick={() => onQuantity(item, item.quantity - 1)}>
          <IoRemove aria-hidden="true" />
        </button>
        <output className="body-3" aria-live="polite">{item.quantity}</output>
        <button type="button" aria-label={"Increase quantity of " + item.title} disabled={busy || atMax} onClick={() => onQuantity(item, item.quantity + 1)}>
          <IoAdd aria-hidden="true" />
        </button>
      </div>

      <p className="oldleaf-cartpage-line title-3">{item.line_total == null ? NO_PRICE : formatMoney(item.line_total)}</p>
    </li>
  );
}

export default function Cart() {
  usePageTitle("Cart");
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(() => Number(localStorage.getItem("cart_count") || 0));
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const apply = (next) => {
    setCart(next);
    setCartCount(next.count);
  };

  useEffect(() => {
    let active = true;
    loadCart().then((next) => { if (active) apply(next); });
    return () => { active = false; };
  }, []);

  const update = async (item, action) => {
    setBusyId(item.book_id);
    setError("");
    try {
      apply(await action());
    } catch (failure) {
      setError(cartErrorMessage(failure));
      loadCart().then(apply); // re-sync in case the server and the page disagree
    } finally {
      setBusyId(null);
    }
  };

  const changeQuantity = (item, quantity) => update(item, () => setQuantity(item, quantity));
  const removeItem = (item) => update(item, () => removeFromCart(item));
  const checkOut = () => (isSignedIn() ? navigate("/checkout") : navigate("/login", { state: { from: "/checkout" } }));

  const items = cart?.items ?? [];

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={cartCount} />
      <div className="oldleaf-content oldleaf-cartpage-content">
        <div className="oldleaf-cartpage-heading">
          <div>
            <h1>Your cart</h1>
            {cart && items.length > 0 && <p className="oldleaf-cartpage-count body-3">{pluralBooks(cart.count)}</p>}
          </div>
          <Link className="oldleaf-cartpage-continue body-6" to="/">
            <IoArrowBack aria-hidden="true" /> Continue browsing
          </Link>
        </div>

        {error && <p className="oldleaf-cartpage-alert body-6" role="alert">{error}</p>}

        {!cart ? (
          <LoadingRows label="Loading your cart" />
        ) : items.length === 0 ? (
          <section className="oldleaf-cartpage-empty" aria-labelledby="oldleaf-cartpage-empty-title">
            <h2 id="oldleaf-cartpage-empty-title">Your cart is empty</h2>
            <p className="body-3">Books you add will wait for you here.</p>
            <Link className="oldleaf-button button-sm" to="/">Browse books</Link>
          </section>
        ) : (
          <div className="oldleaf-cartpage-layout">
            <ul className="oldleaf-cartpage-list" aria-label="Books in your cart">
              {items.map((item) => (
                <CartItem key={item.book_id} item={item} busy={busyId === item.book_id} onQuantity={changeQuantity} onRemove={removeItem} />
              ))}
            </ul>

            <aside className="oldleaf-cartpage-summary" aria-labelledby="oldleaf-cartpage-summary-title">
              <h2 id="oldleaf-cartpage-summary-title" className="title-1">Order summary</h2>
              <dl>
                <div><dt className="body-6">Books</dt><dd className="body-6">{cart.count}</dd></div>
                <div><dt className="body-6">Subtotal</dt><dd className="body-6">{cart.total == null ? NO_PRICE : formatMoney(cart.total)}</dd></div>
                <div className="oldleaf-cartpage-total"><dt className="title-3">Total</dt><dd className="title-1">{cart.total == null ? NO_PRICE : formatMoney(cart.total)}</dd></div>
              </dl>
              <button className="oldleaf-button oldleaf-button-block button-sm" type="button" onClick={checkOut}>
                {isSignedIn() ? "Check out" : "Log in to check out"}
              </button>
              <p className="oldleaf-cartpage-note caption-5">The store confirms prices and stock when you check out.</p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
