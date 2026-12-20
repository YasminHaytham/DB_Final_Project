import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoPerson } from "react-icons/io5";
import LeafMark from "./LeafMark.jsx";
import ThemeSwitch from "./ThemeSwitch.jsx";
import { displayName, getSession, logout } from "../auth.js";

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
  const [session, setSession] = useState(getSession);
  const { signedIn, isAdmin, user } = session;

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
    setAccountOpen(false);
    await logout(); // clears the token, role and every item in the cart (Part 2, logout)
    setSession(getSession());
    navigate("/");
  };

  const menuLink = (to, label) => (
    <Link className="body-6" role="menuitem" to={to} onClick={() => setAccountOpen(false)}>{label}</Link>
  );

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
        <ThemeSwitch />
        {!isAdmin && (
          <button className="oldleaf-cart-button" type="button" aria-label={"Cart, " + cartCount + " books"} onClick={() => navigate("/cart")}>
            <CartMark />
            <span className="oldleaf-cart-count caption-3" aria-hidden="true">{cartCount}</span>
          </button>
        )}
        <div className="oldleaf-account" ref={accountRef}>
          <button
            className="oldleaf-account-button"
            type="button"
            aria-label={signedIn ? "Account menu, signed in as " + (isAdmin ? "administrator" : "customer") : "Account menu"}
            aria-expanded={accountOpen}
            aria-haspopup="menu"
            onClick={() => setAccountOpen((open) => !open)}
          >
            <IoPerson aria-hidden="true" />
          </button>
          {accountOpen && (
            <div className="oldleaf-account-menu" role="menu" aria-label="Account options">
              {signedIn ? (
                <>
                  <div className="oldleaf-account-who">
                    {displayName(user) && <span className="body-6">{displayName(user)}</span>}
                    <small className="caption-5">{isAdmin ? "Administrator" : "Customer"}</small>
                  </div>
                  {menuLink("/search", "Search books")}
                  {isAdmin ? (
                    <>
                      {menuLink("/admin/books/add", "Add a book")}
                      {menuLink("/admin/books/modify", "Modify books")}
                      {menuLink("/admin/orders", "Pending orders")}
                      {menuLink("/reports", "Reports")}
                    </>
                  ) : (
                    <>
                      {menuLink("/cart", "Cart")}
                      {menuLink("/orders", "Past orders")}
                      {menuLink("/profile", "Profile")}
                    </>
                  )}
                  <button className="body-6" role="menuitem" type="button" onClick={logOut}>Log out</button>
                </>
              ) : (
                <>
                  {menuLink("/login", "Log in")}
                  {menuLink("/signup", "Sign up")}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
