import { useState } from "react";
import { Link } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import RequireSession from "../components/RequireSession.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { createAdminUser } from "../admin.js";
import { fieldErrorsFromDetail } from "../auth.js";
import { requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";
import "./Orders.css";
import "./Admin.css";

const EMPTY = { first_name: "", last_name: "", username: "", email: "", phone: "", shipping_address: "", password: "", role: "Customer" };
const ORDER = ["first_name", "last_name", "username", "email", "phone", "shipping_address", "password", "role"];

function AdminUsersView() {
  usePageTitle("Add a user");
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [created, setCreated] = useState(null);
  const [saving, setSaving] = useState(false);

  const bind = (name) => ({
    id: "admin-user-" + name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    ORDER.forEach((key) => {
      if (values.role === "Admin" && ["phone", "shipping_address"].includes(key)) return;
      if (!String(values[key]).trim()) found[key] = "This field is required.";
    });
    if (values.password.length < 8) found.password = "Use at least 8 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) found.email = "Enter a valid email address.";
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) {
      document.getElementById("admin-user-" + ORDER.find((key) => found[key]))?.focus();
      return;
    }

    setSaving(true);
    try {
      const user = await createAdminUser({
        ...values,
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || null,
        shipping_address: values.shipping_address.trim() || null,
      });
      setCreated(user);
      setValues(EMPTY);
      setErrors({});
    } catch (error) {
      const serverErrors = fieldErrorsFromDetail(error?.detail);
      setErrors(serverErrors);
      setFormError(requestErrorMessage(error, "We couldn’t create this user."));
      const first = ORDER.find((key) => serverErrors[key]);
      if (first) document.getElementById("admin-user-" + first)?.focus();
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={0} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Add a user</h1>
            <p className="oldleaf-orders-count body-3">Create a customer or administrator account.</p>
          </div>
          <nav className="oldleaf-orders-links body-6" aria-label="Related admin pages">
            <Link to="/admin/orders">Pending orders</Link>
            <Link to="/admin/books/add">Add a book</Link>
          </nav>
        </div>

        <section className="oldleaf-orders-card oldleaf-admin-narrow" aria-label="New user">
          {created && <p className="oldleaf-notice body-6" role="status">Created {created.first_name} {created.last_name} as {created.role}.</p>}
          {formError && <p className="oldleaf-alert body-6" role="alert">{formError}</p>}
          <form className="oldleaf-form oldleaf-form-grid" onSubmit={submit} noValidate>
            <AuthField {...bind("first_name")} label="First name" autoComplete="given-name" />
            <AuthField {...bind("last_name")} label="Last name" autoComplete="family-name" />
            <AuthField {...bind("username")} label="Username" autoComplete="username" />
            <AuthField {...bind("phone")} label="Phone number" type="tel" autoComplete="tel" hint={values.role === "Admin" ? "Optional for admin accounts." : undefined} />
            <div className="oldleaf-form-full"><AuthField {...bind("email")} label="Email address" type="email" autoComplete="email" /></div>
            <div className="oldleaf-form-full"><AuthField {...bind("shipping_address")} label="Shipping address" multiline autoComplete="street-address" hint={values.role === "Admin" ? "Optional for admin accounts." : undefined} /></div>
            <AuthField {...bind("password")} label="Temporary password" type="password" reveal autoComplete="new-password" hint="At least 8 characters." />
            <AuthField {...bind("role")} label="Role" options={[{ value: "Customer", label: "Customer" }, { value: "Admin", label: "Admin" }]} />
            <div className="oldleaf-form-full">
              <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={saving}>{saving ? "Creating user…" : "Create user"}</button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default function AdminUsers() {
  return <RequireSession role="admin"><AdminUsersView /></RequireSession>;
}
