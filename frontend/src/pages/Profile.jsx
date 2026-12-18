import { useEffect, useState } from "react";
import Page from "../components/Page.jsx";
import FormField from "../components/FormField.jsx";
import { api } from "../api.js";

export default function Profile() {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    shipping_address: "",
  });
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/profile")
      .then((data) => {
        setForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          email: data.email || "",
          phone: data.phone || "",
          shipping_address: data.shipping_address || "",
        });
      })
      .catch((err) => setError(err.message));
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handlePasswordChange(event) {
    setPasswords({ ...passwords, [event.target.name]: event.target.value });
  }

  async function saveProfile(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/profile", { method: "PATCH", body: form });
      setMessage("Your information was updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/profile/password", { method: "PATCH", body: passwords });
      setPasswords({ current_password: "", new_password: "" });
      setMessage("Your password was changed.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Page title="My profile">
      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={saveProfile}>
        <FormField label="First name" name="first_name" value={form.first_name} onChange={handleChange} required />
        <FormField label="Last name" name="last_name" value={form.last_name} onChange={handleChange} required />
        <FormField label="E-mail" name="email" type="email" value={form.email} onChange={handleChange} required />
        <FormField label="Phone number" name="phone" value={form.phone} onChange={handleChange} required />
        <FormField label="Shipping address" name="shipping_address" value={form.shipping_address} onChange={handleChange} required />
        <button type="submit">Save information</button>
      </form>

      <h2>Change password</h2>
      <form onSubmit={savePassword}>
        <FormField label="Current password" name="current_password" type="password" value={passwords.current_password} onChange={handlePasswordChange} required />
        <FormField label="New password" name="new_password" type="password" value={passwords.new_password} onChange={handlePasswordChange} required />
        <button type="submit">Change password</button>
      </form>
    </Page>
  );
}
// logic : When the screen opens,
//  it loads the customer's information from GET /profile and fills the boxes.
//  The customer can change the first name, last name, e-mail, 
// phone number and shipping address, and press "Save information",
//  which sends them to PATCH /profile. A separate form lets the customer 
// change the password by entering the current and the new password, which are sent to PATCH /profile/password.
//  A green message shows success, and a red message shows the server's error