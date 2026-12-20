import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { ROLES, authErrorMessage, getSession, homePathFor, login } from "../auth.js";
import { mergeGuestCart } from "../cart.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";

// Only follow in-app paths that suit the role: admin pages for admins, everything else for customers.
const ADMIN_PATH = /^\/(admin|reports)(\/|$)/;
const safeReturnPath = (from, role) => {
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) return null;
  return ADMIN_PATH.test(from) === (role === ROLES.ADMIN) ? from : null;
};

export default function Login() {
  usePageTitle("Log in");
  const navigate = useNavigate();
  const { state } = useLocation();
  const [alreadySignedIn] = useState(() => getSession());
  const [identifier, setIdentifier] = useState(state?.identifier ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  if (alreadySignedIn.signedIn) return <Navigate to={homePathFor(alreadySignedIn.role)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!identifier.trim()) next.identifier = "Enter your email or username.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    setFormError("");
    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) return document.getElementById("login-" + firstInvalid)?.focus();

    setLoading(true);
    try {
      const { role } = await login(identifier.trim(), password);
      if (role === ROLES.CUSTOMER) await mergeGuestCart().catch(() => {});
      navigate(safeReturnPath(state?.from, role) ?? homePathFor(role), { replace: true });
    } catch (error) {
      setFormError(authErrorMessage(error, "login"));
      setLoading(false);
    }
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={Number(localStorage.getItem("cart_count") || 0)} />
      <div className="oldleaf-content oldleaf-auth-content">
        <section className="oldleaf-auth-card" aria-labelledby="login-title">
          <h1 id="login-title">Log in</h1>
          <p className="oldleaf-auth-lede body-3">Customers and store admins log in here.</p>

          {state?.notice && <p className="oldleaf-notice body-6" role="status">{state.notice}</p>}
          {formError && <p className="oldleaf-alert body-6" role="alert">{formError}</p>}

          <form className="oldleaf-form" onSubmit={submit} noValidate>
            <AuthField id="login-identifier" label="Email or username" autoComplete="username" value={identifier} error={errors.identifier} onChange={(event) => setIdentifier(event.target.value)} />
            <AuthField id="login-password" label="Password" type="password" reveal autoComplete="current-password" value={password} error={errors.password} onChange={(event) => setPassword(event.target.value)} />
            <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={loading}>{loading ? "Logging in…" : "Log in"}</button>
          </form>

          <p className="oldleaf-auth-switch body-6">New to Old Leaf? <Link to="/signup">Create an account</Link></p>
        </section>
      </div>
    </main>
  );
}

//logic : The user enters a username and password.
//  The screen sends them to POST /auth/login.
//  If the server accepts them, the token and the user's role
// are saved and the user goes to the home page. If not,
//  the server's error message is shown and the user stays
//  on the page.