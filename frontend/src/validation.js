// Field rules shared by Signup and Profile. Each returns an object of { field: message } for what is wrong.

export function validateIdentity(values) {
  const errors = {};
  const phoneDigits = values.phone.replace(/\D/g, "");
  if (!values.firstName.trim()) errors.firstName = "Enter your first name.";
  if (!values.lastName.trim()) errors.lastName = "Enter your last name.";
  if (!values.username.trim()) errors.username = "Choose a username.";
  else if (!/^[A-Za-z0-9._-]{3,30}$/.test(values.username.trim())) errors.username = "Use 3–30 letters, numbers, dots, dashes or underscores.";
  if (!values.email.trim()) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address, like name@example.com.";
  if (!values.phone.trim()) errors.phone = "Enter your phone number.";
  else if (!/^\+?[\d\s().-]+$/.test(values.phone.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) errors.phone = "Enter a valid phone number (7–15 digits).";
  if (!values.address.trim()) errors.address = "Enter your shipping address.";
  else if (values.address.trim().length < 8) errors.address = "Add the street, city and country.";
  return errors;
}

export function validateNewPassword(password, confirm, required = "Choose a password.") {
  const errors = {};
  if (!password) errors.password = required;
  else if (password.length < 8) errors.password = "Use at least 8 characters.";
  if (!confirm) errors.confirm = "Re-enter your password.";
  else if (confirm !== password) errors.confirm = "The passwords don’t match.";
  return errors;
}
