import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoPerson } from "react-icons/io5";
import LeafMark from "./LeafMark.jsx";
import { useAuth } from "../AuthContext.jsx";
import { api } from "../api.js";

function CartMark() {
  return (
    <svg className="oldleaf-cart-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6" />
      <circle cx="10" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </svg>
  );
}

export default function StoreHeader({ cartCount = 0 }) {
  const navigate = useNavigate();
  const accountRef = useRef(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const auth = useAuth();

  useEffect(() => {
    if (!accountOpen) return undefined;
    const closeMenu = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountOpen]);

  const logOut = async () => {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch (error) {
    // even if the server fails, we still log out on this device
  }
  auth.logout();
  setAccountOpen(false);
  navigate("/");
  };
  return (
    <header className="oldleaf-header">
      <Link className="oldleaf-brand" to="/" aria-label="Fantacy Bookshop home">
        <LeafMark className="oldleaf-logo" />
        <span className="oldleaf-brand-copy">
         <span className="title-1">Fantacy</span>
          <small>independent bookshop</small>
        </span>
      </Link>
      <div className="oldleaf-nav-actions">
        <button className="oldleaf-cart-button" type="button" aria-label={"Cart, " + cartCount + " books"} onClick={() => navigate("/cart")}>
          <CartMark />
          <span className="oldleaf-cart-count caption-3" aria-hidden="true">{cartCount}</span>
        </button>
        <div className="oldleaf-account" ref={accountRef}>
          <button
            className="oldleaf-account-button"
            type="button"
            aria-label="Account menu"
            aria-expanded={accountOpen}
            aria-haspopup="menu"
            onClick={() => setAccountOpen((open) => !open)}
          >
            <IoPerson aria-hidden="true" />
          </button>
          {accountOpen && (
  <div className="oldleaf-account-menu" role="menu" aria-label="Account options">
    {auth.isLoggedIn ? (
      <>
        <Link className="body-6" role="menuitem" to="/profile" onClick={() => setAccountOpen(false)}>Profile</Link>
        <Link className="body-6" role="menuitem" to="/orders" onClick={() => setAccountOpen(false)}>My orders</Link>
        {auth.isAdmin && (
          <>
            <Link className="body-6" role="menuitem" to="/admin/books/add" onClick={() => setAccountOpen(false)}>Add book</Link>
            <Link className="body-6" role="menuitem" to="/admin/books/modify" onClick={() => setAccountOpen(false)}>Modify book</Link>
            <Link className="body-6" role="menuitem" to="/admin/orders" onClick={() => setAccountOpen(false)}>Publisher orders</Link>
            <Link className="body-6" role="menuitem" to="/reports" onClick={() => setAccountOpen(false)}>Reports</Link>
          </>
        )}
        <button className="body-6" role="menuitem" type="button" onClick={logOut}>Log out</button>
      </>
    ) : (
      <>
        <Link className="body-6" role="menuitem" to="/login" onClick={() => setAccountOpen(false)}>Log in</Link>
        <Link className="body-6" role="menuitem" to="/signup" onClick={() => setAccountOpen(false)}>Sign up</Link>
      </>
    )}
  </div>
)}
        </div>
      </div>
    </header>
  );
}
