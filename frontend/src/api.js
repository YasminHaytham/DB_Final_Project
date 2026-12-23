const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export async function api(path, options = {}) { //one function that every screen uses to call the backend
  const token = localStorage.getItem("auth_token"); //reads the login token saved by the Login screen. It is null if nobody is logged in.

  const response = await fetch(API_BASE_URL + path, { 
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: options.body == null ? undefined : typeof options.body === "string" ? options.body : JSON.stringify(options.body),
  });
  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`);
    error.status = response.status;
    try { error.detail = (await response.json()).detail; } catch { /* body is not JSON */ }
    throw error;
  }
  if (response.status === 204) return null;
  return response.json();
}
