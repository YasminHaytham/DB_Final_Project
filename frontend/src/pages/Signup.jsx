import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Page from "../components/Page.jsx";
import FormField from "../components/FormField.jsx";
import { api } from "../api.js";

export default function Signup() {
  const [form, setForm] = useState({
    username: "",
    password: "",
    last_name: "",
    first_name: "",
    email: "",
    phone: "",
    shipping_address: "",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      await api("/auth/signup", { method: "POST", body: form });
      navigate("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Page title="Sign up">
      <form onSubmit={handleSubmit}>
        <FormField label="Username" name="username" value={form.username} onChange={handleChange} required />
        <FormField label="Password" name="password" type="password" value={form.password} onChange={handleChange} required />
        <FormField label="First name" name="first_name" value={form.first_name} onChange={handleChange} required />
        <FormField label="Last name" name="last_name" value={form.last_name} onChange={handleChange} required />
        <FormField label="E-mail" name="email" type="email" value={form.email} onChange={handleChange} required />
        <FormField label="Phone number" name="phone" value={form.phone} onChange={handleChange} required />
        <FormField label="Shipping address" name="shipping_address" value={form.shipping_address} onChange={handleChange} required />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit">Create account</button>
      </form>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </Page>
  );
}

//logic: The new customer fills in username, 
// password, first name, last name, e-mail, 
// phone number and shipping address. All fields are required.
//  The screen sends them to POST /auth/signup. 
// On success the user is sent to the login page. 
// If the username or e-mail already exists, 
// the server's message is shown and the user stays on the page.