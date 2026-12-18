import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Page from "../components/Page.jsx";
import FormField from "../components/FormField.jsx";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const auth = useAuth();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { username: username, password: password },
      });
      auth.login(data.access_token, data.user);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Page title="Login">
      <form onSubmit={handleSubmit}>
        <FormField label="Username" name="username" value={username}
                   onChange={(e) => setUsername(e.target.value)} required />
        <FormField label="Password" name="password" type="password" value={password}
                   onChange={(e) => setPassword(e.target.value)} required />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit">Log in</button>
      </form>
      <p>No account yet? <Link to="/signup">Sign up</Link></p>
    </Page>
  );
}

//logic : The user enters a username and password.
//  The screen sends them to POST /auth/login.
//  If the server accepts them, the token and the user's role
// are saved and the user goes to the home page. If not,
//  the server's error message is shown and the user stays
//  on the page.