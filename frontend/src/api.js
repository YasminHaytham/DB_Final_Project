const API_BASE_URL = "http://localhost:8000";

export async function api(path, options = {}) {
  const token = localStorage.getItem("auth_token");
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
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
