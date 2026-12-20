// Customer profile (Part 2: edit personal information, including the password).
//
// backend/API.md documents GET /profile -> {id, name, email}, PATCH /profile {name?, email?} and
// PATCH /profile/password {current_password, new_password} (204). The Part 2 fields beyond name and
// email (first/last name, username, phone, shipping address) are sent and read alongside them; a
// server that doesn't know them simply won't return them.
import { api } from "./api.js";
import { isMissing, notReady } from "./orders.js";

const first = (...values) => values.find((value) => value != null && value !== "");

function splitName(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { firstName: parts[0] ?? "", lastName: "" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}

export function normalizeProfile(data) {
  const split = splitName(data.name);
  return {
    firstName: first(data.first_name, split.firstName, ""),
    lastName: first(data.last_name, split.lastName, ""),
    username: first(data.username, ""),
    email: first(data.email, ""),
    phone: first(data.phone, data.phone_number, ""),
    address: first(data.shipping_address, data.address, ""),
  };
}

export async function getProfile() {
  const data = await api("/profile");
  if (!data || typeof data !== "object" || (data.email == null && data.name == null && data.first_name == null)) throw notReady(); // placeholder router
  return normalizeProfile(data);
}

// `changes` holds only the fields that differ from what was loaded, in form-field names.
export async function saveProfile(changes, next) {
  const body = {};
  if ("firstName" in changes || "lastName" in changes) {
    body.name = `${next.firstName} ${next.lastName}`.trim();
    body.first_name = next.firstName;
    body.last_name = next.lastName;
  }
  if ("username" in changes) body.username = next.username;
  if ("email" in changes) body.email = next.email;
  if ("phone" in changes) body.phone = next.phone;
  if ("address" in changes) body.shipping_address = next.address;
  const options = (method) => ({ method, body: JSON.stringify(body) });
  try {
    return await api("/profile", options("PATCH"));
  } catch (error) {
    if (!isMissing(error)) throw error;
    return api("/profile", options("PUT"));
  }
}

export function changePassword(currentPassword, newPassword) {
  return api("/profile/password", { method: "PATCH", body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) });
}
