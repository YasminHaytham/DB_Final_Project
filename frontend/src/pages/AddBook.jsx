import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthField from "../components/AuthField.jsx";
import AuthorsField from "../components/AuthorsField.jsx";
import RequireSession from "../components/RequireSession.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { addBook, CATEGORIES, listPublishers, normalizeIsbn } from "../admin.js";
import { fieldErrorsFromDetail } from "../auth.js";
import { requestErrorMessage } from "../orders.js";
import usePageTitle from "../usePageTitle.js";
import "./Auth.css";
import "./Orders.css";
import "./Admin.css";

const EMPTY = {
  isbn: "",
  title: "",
  publisher: "",
  publisherAddress: "",
  publisherPhones: "",
  year: "",
  price: "",
  category: "",
  stock: "0",
  threshold: ""
};

const SERVER_FIELDS = {
  publication_year: "year",
  unit_price: "price",
  quantity_available: "stock"
};

const ORDER = [
  "isbn",
  "title",
  "authors",
  "publisher",
  "publisherAddress",
  "publisherPhones",
  "year",
  "category",
  "price",
  "stock",
  "threshold"
];

const whole = (value) => /^\d+$/.test(value.trim());

function validate(values, authors, publishers) {
  const errors = {};
  const isbn = normalizeIsbn(values.isbn);

  if (!isbn) {
    errors.isbn = "Enter the ISBN.";
  } else if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) {
    errors.isbn = "An ISBN has 10 or 13 characters, like 978-0-13-110362-7.";
  }

  if (!values.title.trim()) {
    errors.title = "Enter the title.";
  }

  if (authors.every((author) => !author.trim())) {
    errors.authors = "Add at least one author.";
  }

  if (!values.publisher.trim()) {
    errors.publisher = "Enter the publisher.";
  } else {
    const existingPublisher = publishers.some(
      (name) => name.toLowerCase() === values.publisher.trim().toLowerCase()
    );

    if (!existingPublisher) {
      if (!values.publisherAddress.trim()) {
        errors.publisherAddress = "Enter the new publisher’s address.";
      }

      if (!values.publisherPhones.split(/[\n,]/).some((phone) => phone.trim())) {
        errors.publisherPhones = "Enter at least one publisher phone number.";
      }
    }
  }

  const year = Number(values.year);

  if (!values.year.trim()) {
    errors.year = "Enter the publication year.";
  } else if (!whole(values.year) || year < 1000 || year > new Date().getFullYear() + 1) {
    errors.year = "Enter a four-digit year.";
  }

  if (!values.category) {
    errors.category = "Choose a category.";
  }

  if (!values.price.trim()) {
    errors.price = "Enter the selling price.";
  } else if (!/^\d+(\.\d{1,2})?$/.test(values.price.trim()) || Number(values.price) <= 0) {
    errors.price = "Enter a price above zero, like 24.99.";
  }

  if (!whole(values.stock)) {
    errors.stock = "Enter 0 or more copies.";
  }

  if (!values.threshold.trim()) {
    errors.threshold = "Enter the stock threshold.";
  } else if (!whole(values.threshold)) {
    errors.threshold = "Enter 0 or a whole number.";
  }

  return errors;
}

function AddBookView() {
  usePageTitle("Add a book");

  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [authors, setAuthors] = useState([""]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(null);
  const [publishers, setPublishers] = useState([]);

  useEffect(() => {
    listPublishers().then(setPublishers);
  }, []);

  const bind = (name) => ({
    id: "book-" + name,
    value: values[name],
    error: errors[name],
    onChange: (event) =>
      setValues((current) => ({
        ...current,
        [name]: event.target.value
      }))
  });

  const submit = async (event) => {
    event.preventDefault();

    const found = validate(values, authors, publishers);
    setErrors(found);
    setFormError("");

    const firstInvalid = ORDER.find((name) => found[name]);

    if (firstInvalid) {
      return document
        .getElementById(firstInvalid === "authors" ? "book-authors-0" : "book-" + firstInvalid)
        ?.focus();
    }

    const payload = {
      isbn: normalizeIsbn(values.isbn),
      title: values.title.trim(),
      authors: [...new Set(authors.map((author) => author.trim()).filter(Boolean))],
      publisher: values.publisher.trim(),
      publisher_address: values.publisherAddress.trim() || null,
      publisher_phones: values.publisherPhones
        .split(/[\n,]/)
        .map((phone) => phone.trim())
        .filter(Boolean),
      publication_year: Number(values.year),
      unit_price: Number(values.price),
      category: values.category,
      quantity: Number(values.stock),
      threshold: Number(values.threshold)
    };

    setSaving(true);

    try {
      await addBook(payload);
      setAdded({
        isbn: payload.isbn,
        title: payload.title
      });
    } catch (error) {
      const fromServer = {};

      Object.entries(fieldErrorsFromDetail(error?.detail)).forEach(([key, text]) => {
        fromServer[SERVER_FIELDS[key] ?? key] = text;
      });

      setErrors(fromServer);
      setFormError(requestErrorMessage(error, "We couldn’t add this book."));

      const firstServer = ORDER.find((name) => fromServer[name]);

      if (firstServer && firstServer !== "authors") {
        document.getElementById("book-" + firstServer)?.focus();
      }

      setSaving(false);
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setAuthors([""]);
    setErrors({});
    setFormError("");
    setAdded(null);
    setSaving(false);
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={0} />

      <div className="oldleaf-content oldleaf-orders-content">
        <div className="oldleaf-orders-heading">
          <div>
            <h1 className="oldleaf-orders-title">Add a book</h1>
            <p className="oldleaf-orders-count body-3">
              Enter the book’s details and the stock level to maintain.
            </p>
          </div>

          <nav className="oldleaf-orders-links body-6" aria-label="Related admin pages">
            <Link to="/admin/books/modify">Modify books</Link>
            <Link to="/admin/orders">Pending orders</Link>
          </nav>
        </div>

        {added ? (
          <section
            className="oldleaf-orders-card oldleaf-admin-narrow"
            aria-labelledby="added-title"
          >
            <h2 id="added-title" className="oldleaf-orders-subtitle">
              Book added
            </h2>

            <p className="oldleaf-notice body-6" role="status">
              {added.title} (ISBN {added.isbn}) is now in the catalog.
            </p>

            <div className="oldleaf-orders-actions">
              <button
                className="oldleaf-button button-sm"
                type="button"
                onClick={reset}
              >
                Add another book
              </button>

              <button
                className="oldleaf-button oldleaf-button-secondary button-sm"
                type="button"
                onClick={() =>
                  navigate("/admin/books/modify", {
                    state: { isbn: added.isbn }
                  })
                }
              >
                Edit this book
              </button>
            </div>
          </section>
        ) : (
          <section
            className="oldleaf-orders-card oldleaf-admin-narrow"
            aria-label="New book"
          >
            {formError && (
              <p className="oldleaf-alert body-6" role="alert">
                {formError}
              </p>
            )}

            <form
              className="oldleaf-form oldleaf-form-grid"
              onSubmit={submit}
              noValidate
            >
              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("isbn")}
                  label="ISBN"
                  hint="10 or 13 characters. Hyphens are fine."
                  autoComplete="off"
                />
              </div>

              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("title")}
                  label="Title"
                  autoComplete="off"
                />
              </div>

              <div className="oldleaf-form-full">
                <AuthorsField
                  id="book-authors"
                  value={authors}
                  onChange={setAuthors}
                  error={errors.authors}
                />
              </div>

              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("publisher")}
                  label="Publisher"
                  list="oldleaf-publishers"
                  autoComplete="off"
                  hint={
                    publishers.length
                      ? "Pick an existing publisher or type a new one. New publishers need contact details below."
                      : "New publishers need contact details below."
                  }
                />

                <datalist id="oldleaf-publishers">
                  {publishers.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("publisherAddress")}
                  label="New publisher address"
                  autoComplete="street-address"
                  hint="Required only when adding a new publisher."
                />
              </div>

              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("publisherPhones")}
                  label="New publisher phone number(s)"
                  autoComplete="tel"
                  hint="Separate multiple numbers with commas. Required only when adding a new publisher."
                />
              </div>

              <AuthField
                {...bind("year")}
                label="Publication year"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
              />

              <AuthField
                {...bind("category")}
                label="Category"
                options={[
                  { value: "", label: "Choose a category" },
                  ...CATEGORIES
                ]}
              />

              <AuthField
                {...bind("price")}
                label="Selling price"
                inputMode="decimal"
                autoComplete="off"
              />

              <AuthField
                {...bind("stock")}
                label="Copies in stock"
                inputMode="numeric"
                autoComplete="off"
              />

              <div className="oldleaf-form-full">
                <AuthField
                  {...bind("threshold")}
                  label="Stock threshold"
                  inputMode="numeric"
                  autoComplete="off"
                  hint="The minimum quantity to keep. A publisher order is placed automatically when stock falls below it."
                />
              </div>

              <div className="oldleaf-form-full">
                <button
                  className="oldleaf-button oldleaf-button-block button-sm"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Adding book…" : "Add book"}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}

export default function AddBook() {
  return (
    <RequireSession role="admin">
      <AddBookView />
    </RequireSession>
  );
}