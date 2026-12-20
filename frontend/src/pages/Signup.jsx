import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { validateIdentity, validateNewPassword } from "../validation.js";
import { authErrorMessage, fieldErrorsFromDetail, getSession, homePathFor, signup } from "../auth.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";

const EMPTY = { firstName: "", lastName: "", username: "", email: "", phone: "", address: "", password: "", confirm: "" };
const FIELD_ORDER = ["firstName", "lastName", "username", "phone", "email", "address", "password", "confirm"];

const validate = (values) => ({ ...validateIdentity(values), ...validateNewPassword(values.password, values.confirm) });

export default function Signup() {
  usePageTitle("Create account");
  const navigate = useNavigate();
  const [alreadySignedIn] = useState(() => getSession());
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  if (alreadySignedIn.signedIn) return <Navigate to={homePathFor(alreadySignedIn.role)} replace />;

  const bind = (name) => ({
    id: "signup-" + name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  });
  const focusFirst = (found) => {
    const first = FIELD_ORDER.find((name) => found[name]);
    if (first) document.getElementById("signup-" + first)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return focusFirst(found);

    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    setLoading(true);
    try {
      await signup({
        name: `${firstName} ${lastName}`, // the shape documented in backend/API.md
        first_name: firstName,
        last_name: lastName,
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        shipping_address: values.address.trim(),
        password: values.password,
      });
      navigate("/login", { replace: true, state: { notice: "Your account is ready. Log in to start shopping.", identifier: values.email.trim() } });
    } catch (error) {
      const fromServer = fieldErrorsFromDetail(error?.detail);
      setErrors(fromServer);
      setFormError(authErrorMessage(error, "signup"));
      focusFirst(fromServer);
      setLoading(false);
    }
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={Number(localStorage.getItem("cart_count") || 0)} />
      <div className="oldleaf-content oldleaf-auth-content">
        <section className="oldleaf-auth-card oldleaf-auth-wide" aria-labelledby="signup-title">
          <h1 id="signup-title">Create your account</h1>
          <p className="oldleaf-auth-lede body-3">Sign up as a customer to keep a cart, check out and see your past orders.</p>

          {formError && <p className="oldleaf-alert body-6" role="alert">{formError}</p>}

          <form className="oldleaf-form oldleaf-form-grid" onSubmit={submit} noValidate>
            <AuthField {...bind("firstName")} label="First name" autoComplete="given-name" />
            <AuthField {...bind("lastName")} label="Last name" autoComplete="family-name" />
            <AuthField {...bind("username")} label="Username" autoComplete="username" />
            <AuthField {...bind("phone")} label="Phone number" type="tel" autoComplete="tel" />
            <div className="oldleaf-form-full"><AuthField {...bind("email")} label="Email address" type="email" autoComplete="email" /></div>
            <div className="oldleaf-form-full"><AuthField {...bind("address")} label="Shipping address" multiline autoComplete="street-address" hint="Street, city and country." /></div>
            <AuthField {...bind("password")} label="Password" type="password" reveal autoComplete="new-password" hint="At least 8 characters." />
            <AuthField {...bind("confirm")} label="Confirm password" type="password" reveal autoComplete="new-password" />
            <div className="oldleaf-form-full">
              <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
            </div>
          </form>

          <p className="oldleaf-auth-switch body-6">Already have an account? <Link to="/login">Log in</Link></p>
        </section>
      </div>
    </main>
  );
}

//logic: The new customer fills in username, 
// password, first name, last name, e-mail, 
// phone number and shipping address. All fields are required.
//  The screen sends them to POST /auth/signup. 
// On success the user is sent to the login page. 
// If the username or e-mail already exists, 
// the server's message is shown and the user stays on the page.