const API_BASE_URL = "http://localhost:8000"; //address of the FastAPI server

export async function api(path, options = {}) { //one function that every screen uses to call the backend
  const token = localStorage.getItem("auth_token"); //reads the login token saved by the Login screen. It is null if nobody is logged in.

  const response = await fetch(API_BASE_URL + path, { 
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      window.location.href = "/login";
    }
    let message = "Request failed: " + response.status;
    if (data && typeof data.detail === "string") {
      message = data.detail;
    }
    throw new Error(message);
  }

  return data;
}