// Session + auth helpers (frontend only).
//
// Contract used (backend/API.md): POST /auth/signup, POST /auth/login, GET /profile, POST /auth/logout.
// API.md does not say how a user's role is returned, so the role is read defensively from the login
// response, then the token payload, then GET /profile. If none carries a role the user is a Customer
// (admins are pre-seeded in the database, so an undetectable role never grants admin access).
import { api } from "./api.js";

const TOKEN_KEY = "auth_token";
const ROLE_KEY = "auth_role";
const USER_KEY = "auth_user";
const CART_KEYS = ["cart_items", "cart_count"];

export const ROLES = { ADMIN: "admin", CUSTOMER: "customer" };

export function normalizeRole(source) {
  if (!source || typeof source !== "object") return null;
  const raw = source.role ?? source.user_type ?? source.userType ?? source.account_type ?? source.type;
  if (typeof raw === "string") {
    const value = raw.trim().toLowerCase();
    if (value === "admin" || value === "administrator") return ROLES.ADMIN;
    if (value === "customer" || value === "user") return ROLES.CUSTOMER;
  }
  const flag = source.is_admin ?? source.isAdmin;
  if (flag === true || flag === 1) return ROLES.ADMIN;
  if (flag === false || flag === 0) return ROLES.CUSTOMER;
  return null;
}

function roleFromToken(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return normalizeRole(JSON.parse(atob(part)));
  } catch {
    return null; // not a JWT
  }
}

export function getSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  let user = null;
  try { user = JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { /* ignore */ }
  const role = token ? localStorage.getItem(ROLE_KEY) || ROLES.CUSTOMER : null;
  return { signedIn: Boolean(token), token, role, isAdmin: role === ROLES.ADMIN, user };
}

export const displayName = (user) =>
  user?.name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.username || user?.email || "";

export const homePathFor = (role) => (role === ROLES.ADMIN ? "/admin/orders" : "/");

function saveSession({ token, role, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ROLE_KEY, role);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

// Keep the saved name (shown in the header menu) in step with profile edits.
export function updateStoredUser(fields) {
  const current = getSession().user ?? {};
  localStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...fields }));
}

export function clearSession() {
  [TOKEN_KEY, ROLE_KEY, USER_KEY, ...CART_KEYS].forEach((key) => localStorage.removeItem(key));
}

// A 401 from the API means the token is no longer valid. Unlike logout, this keeps the cart.
export function dropExpiredSession() {
  [TOKEN_KEY, ROLE_KEY, USER_KEY].forEach((key) => localStorage.removeItem(key));
}

export async function login(identifier, password) {
  // API.md names the field "email"; the Part 2 spec also has usernames, so either is accepted in the box.
  const data = await api("/auth/login", { method: "POST", body: JSON.stringify({ email: identifier, password }) });
  const token = data?.access_token ?? data?.token;
  if (!token) throw Object.assign(new Error("Login response had no token"), { code: "no_token" });

  localStorage.setItem(TOKEN_KEY, token); // api() reads it for the follow-up request
  let role = normalizeRole(data) ?? normalizeRole(data.user) ?? roleFromToken(token);
  let user = data.user ?? null;
  if (!role || !user) {
    try {
      const profile = await api("/profile");
      role ??= normalizeRole(profile);
      user ??= profile;
    } catch { /* profile endpoint not available yet */ }
  }
  role ??= ROLES.CUSTOMER;
  saveSession({ token, role, user });
  return { role, user };
}

export function signup(fields) {
  return api("/auth/signup", { method: "POST", body: JSON.stringify(fields) });
}

// Part 2: logging out removes everything in the current cart.
export async function logout() {
  if (localStorage.getItem(TOKEN_KEY)) {
    await api("/auth/logout", { method: "POST" }).catch(() => {}); // server clears its cart and token
  }
  clearSession();
}

// FastAPI 422 bodies look like {detail: [{loc: ["body", "email"], msg: "..."}]}.
const FIELD_BY_KEY = { first_name: "firstName", last_name: "lastName", shipping_address: "address", name: "firstName" };
export function fieldErrorsFromDetail(detail) {
  const errors = {};
  if (!Array.isArray(detail)) return errors;
  for (const item of detail) {
    const key = item?.loc?.[item.loc.length - 1];
    if (typeof key === "string" && typeof item.msg === "string") errors[FIELD_BY_KEY[key] ?? key] ??= item.msg;
  }
  return errors;
}

export function authErrorMessage(error, kind) {
  if (error?.status == null) return "We couldn’t reach the server. Check your connection and that the API is running.";
  if ([404, 405, 501].includes(error.status)) return kind === "signup" ? "Sign-up isn’t available yet. Try again later." : "Log in isn’t available yet. Try again later.";
  if (error.status === 401) return "The email, username or password is incorrect.";
  if (error.status === 409) return typeof error.detail === "string" ? error.detail : "An account with that email or username already exists.";
  if (error.status === 422) return "Some details are invalid. Check the highlighted fields and try again.";
  return "Something went wrong. Try again.";
}
