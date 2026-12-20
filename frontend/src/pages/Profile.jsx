import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import LoadingRows from "../components/LoadingRows.jsx";
import RequireSession from "../components/RequireSession.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { dropExpiredSession, fieldErrorsFromDetail, updateStoredUser } from "../auth.js";
import { requestErrorMessage } from "../orders.js";
import { changePassword, getProfile, saveProfile } from "../profile.js";
import usePageTitle from "../usePageTitle.js";
import { validateIdentity, validateNewPassword } from "../validation.js";
import "./Auth.css";
import "./Orders.css";

const FIELDS = ["firstName", "lastName", "username", "phone", "email", "address"];
const NO_PASSWORD = { current: "", password: "", confirm: "" };

function ProfileView() {
  usePageTitle("Profile");
  const navigate = useNavigate();
  const [saved, setSaved] = useState(null); // what the server last gave us
  const [values, setValues] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { kind: "ok" | "error", text }
  const [saving, setSaving] = useState(false);
  const [passwords, setPasswords] = useState(NO_PASSWORD);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [changing, setChanging] = useState(false);

  const expire = useCallback(() => {
    dropExpiredSession();
    navigate("/login", { replace: true, state: { from: "/profile", notice: "Your session expired. Log in to see your profile." } });
  }, [navigate]);

  const load = useCallback(async () => {
    setLoadError("");
    setSaved(null);
    try {
      const profile = await getProfile();
      setSaved(profile);
      setValues(profile);
    } catch (error) {
      if (error?.status === 401) return expire();
      setLoadError(requestErrorMessage(error, "We couldn’t load your profile."));
    }
  }, [expire]);

  useEffect(() => { load(); }, [load]);

  const changed = saved ? FIELDS.filter((name) => values[name].trim() !== saved[name]) : [];

  const bind = (name) => ({
    id: "profile-" + name,
    value: values[name],
    error: errors[name],
    onChange: (event) => { setValues((current) => ({ ...current, [name]: event.target.value })); setMessage(null); },
  });
  const bindPassword = (name) => ({
    id: "password-" + name,
    value: passwords[name],
    error: passwordErrors[name],
    onChange: (event) => { setPasswords((current) => ({ ...current, [name]: event.target.value })); setPasswordMessage(null); },
  });

  const submitDetails = async (event) => {
    event.preventDefault();
    const found = validateIdentity(values);
    setErrors(found);
    setMessage(null);
    const firstInvalid = FIELDS.find((name) => found[name]);
    if (firstInvalid) return document.getElementById("profile-" + firstInvalid)?.focus();

    const next = Object.fromEntries(FIELDS.map((name) => [name, values[name].trim()]));
    const changes = Object.fromEntries(changed.map((name) => [name, next[name]]));
    setSaving(true);
    try {
      await saveProfile(changes, next);
      setSaved(next);
      setValues(next);
      updateStoredUser({ name: `${next.firstName} ${next.lastName}`.trim(), email: next.email, username: next.username });
      setMessage({ kind: "ok", text: "Your details are saved." });
    } catch (error) {
      if (error?.status === 401) return expire();
      const fromServer = fieldErrorsFromDetail(error?.detail);
      setErrors(fromServer);
      setMessage({ kind: "error", text: requestErrorMessage(error, "We couldn’t save your details.") });
      const firstServer = FIELDS.find((name) => fromServer[name]);
      if (firstServer) document.getElementById("profile-" + firstServer)?.focus();
    } finally {
      setSaving(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    const found = validateNewPassword(passwords.password, passwords.confirm, "Choose a new password.");
    if (!passwords.current) found.current = "Enter your current password.";
    else if (!found.password && passwords.password === passwords.current) found.password = "Choose a password you haven’t used here before.";
    setPasswordErrors(found);
    setPasswordMessage(null);
    const firstInvalid = ["current", "password", "confirm"].find((name) => found[name]);
    if (firstInvalid) return document.getElementById("password-" + firstInvalid)?.focus();

    setChanging(true);
    try {
      await changePassword(passwords.current, passwords.password);
      setPasswords(NO_PASSWORD);
      setPasswordMessage({ kind: "ok", text: "Your password is changed." });
    } catch (error) {
      if (error?.status === 401) return expire();
      if (error?.status === 400) {
        setPasswordErrors({ current: "That isn’t your current password." });
        document.getElementById("password-current")?.focus();
      } else {
        setPasswordErrors(fieldErrorsFromDetail(error?.detail));
        setPasswordMessage({ kind: "error", text: requestErrorMessage(error, "We couldn’t change your password.") });
      }
    } finally {
      setChanging(false);
    }
  };

  const note = (feedback) => feedback && (
    <p className={feedback.kind === "ok" ? "oldleaf-notice body-6" : "oldleaf-alert body-6"} role={feedback.kind === "ok" ? "status" : "alert"}>{feedback.text}</p>
  );

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={Number(localStorage.getItem("cart_count") || 0)} />
      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Profile</h1>
            <p className="oldleaf-orders-count body-3">Your details and password.</p>
          </div>
        </div>

        {loadError ? (
          <div className="oldleaf-orders-card" role="alert">
            <p className="oldleaf-orders-lede body-3">{loadError}</p>
            <button className="oldleaf-button oldleaf-button-secondary button-sm" type="button" onClick={load}>Try again</button>
          </div>
        ) : !saved ? (
          <LoadingRows label="Loading your profile" />
        ) : (
          <div className="oldleaf-orders-layout">
            <section className="oldleaf-orders-card" aria-labelledby="details-heading">
              <h2 id="details-heading" className="oldleaf-orders-subtitle">Personal information</h2>
              {note(message)}
              <form className="oldleaf-form oldleaf-form-grid" onSubmit={submitDetails} noValidate>
                <AuthField {...bind("firstName")} label="First name" autoComplete="given-name" />
                <AuthField {...bind("lastName")} label="Last name" autoComplete="family-name" />
                <AuthField {...bind("username")} label="Username" autoComplete="username" />
                <AuthField {...bind("phone")} label="Phone number" type="tel" autoComplete="tel" />
                <div className="oldleaf-form-full"><AuthField {...bind("email")} label="Email address" type="email" autoComplete="email" /></div>
                <div className="oldleaf-form-full"><AuthField {...bind("address")} label="Shipping address" multiline autoComplete="street-address" /></div>
                <div className="oldleaf-form-full">
                  <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={saving || changed.length === 0}>{saving ? "Saving…" : "Save changes"}</button>
                </div>
              </form>
            </section>

            <section className="oldleaf-orders-card" aria-labelledby="password-heading">
              <h2 id="password-heading" className="oldleaf-orders-subtitle">Password</h2>
              {note(passwordMessage)}
              <form className="oldleaf-form" onSubmit={submitPassword} noValidate>
                <AuthField {...bindPassword("current")} label="Current password" type="password" reveal autoComplete="current-password" />
                <AuthField {...bindPassword("password")} label="New password" type="password" reveal autoComplete="new-password" hint="At least 8 characters." />
                <AuthField {...bindPassword("confirm")} label="Confirm new password" type="password" reveal autoComplete="new-password" />
                <button className="oldleaf-button oldleaf-button-block button-sm" type="submit" disabled={changing}>{changing ? "Changing…" : "Change password"}</button>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default function Profile() {
  return <RequireSession role="customer"><ProfileView /></RequireSession>;
}
// logic : When the screen opens,
//  it loads the customer's information from GET /profile and fills the boxes.
//  The customer can change the first name, last name, e-mail, 
// phone number and shipping address, and press "Save information",
//  which sends them to PATCH /profile. A separate form lets the customer 
// change the password by entering the current and the new password, which are sent to PATCH /profile/password.
//  A green message shows success, and a red message shows the server's error