import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoAdd } from "react-icons/io5";
import BookshopHero from "../components/BookshopHero.jsx";
import BookCoverArt from "../components/BookCoverArt.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { addToCart as addBookToCart, cartErrorMessage } from "../cart.js";
import { CATEGORIES } from "../data/books.js";
import { api } from "../api.js";
import { toBook } from "../toBook.js";
import "./Search.css";

function BookStack({ books, activeIndex }) {
  const stackedBooks = books.length > 0
    ? Array.from({ length: Math.min(4, books.length) }, (_, depth) => books[(activeIndex + depth) % books.length])
    : [];

  return (
    <div className="oldleaf-stack" aria-label="Featured book covers">
      {stackedBooks.map((book, depth) => (
        <Link
          className="oldleaf-stack-book"
          key={book.id}
          to={"/books/" + book.id}
          state={{ heroBookFlip: true }}
          aria-label={"View details for " + book.title}
          style={{
            zIndex: stackedBooks.length - depth,
            transform: "translate(calc(-50% + " + (depth * 25) + "px), calc(-50% - " + (depth * 15) + "px)) rotate(" + (depth * 4) + "deg) scale(" + (1 - depth * 0.035) + ")",
          }}
        >
          <BookCoverArt book={book} />
        </Link>
      ))}
    </div>
  );
}

export default function Search() {
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(() => Number(localStorage.getItem("cart_count") || 0));
  const [cartNotice, setCartNotice] = useState("");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All books");
  const [activeIndex, setActiveIndex] = useState(0);
  const [books, setBooks] = useState([]);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);
  const searchId = useRef(0);

  const runSearch = useCallback(async (term = "") => {
    const requestId = ++searchId.current;
    setError("");
    setCartNotice("");
    setActiveIndex(0);
    setSearching(true);
    try {
      const value = term.trim();
      const category = CATEGORIES.find((item) => item.toLowerCase() === value.toLowerCase());
      const searches = !value
        ? [{}]
        : category
          ? [{ category }]
          : ["title", "author", "publisher", "isbn"].map((key) => ({ [key]: value }));
      const results = await Promise.all(searches.map(async (filters) => {
        const params = new URLSearchParams(filters);
        const data = await api("/books/search" + (params.size ? "?" + params : ""));
        return data.items;
      }));
      const unique = new Map(results.flat().map((book) => [book.isbn, book]));
      if (requestId === searchId.current) setBooks([...unique.values()].map(toBook));
    } catch (err) {
      if (requestId !== searchId.current) return;
      setBooks([]);
      setError(err.detail || err.message);
    } finally {
      if (requestId === searchId.current) setSearching(false);
    }
  }, []);
  useEffect(() => { runSearch(); }, [runSearch]);

  const goToBook = useCallback((heroBookId) => {
    if (!books.length) return;
    const heroIndex = Math.max(0, Number.parseInt(heroBookId, 10) - 1 || 0);
    const selected = books[heroIndex % books.length];
    navigate("/books/" + encodeURIComponent(selected.isbn), { state: { heroBookFlip: true } });
  }, [books, navigate]);
  const filteredBooks = useMemo(() => books, [books]);

  const submitSearch = (event) => {
    event.preventDefault();
    setActiveCategory("All books");
    runSearch(query);
  };

  useEffect(() => {
    if (filteredBooks.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % filteredBooks.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [filteredBooks.length]);

  const addToCart = async (book) => {
    setCartNotice("");
    try {
      setCartCount((await addBookToCart(book)).count);
    } catch (error) {
      setCartNotice(cartErrorMessage(error));
    }
  };

  const currentBook = filteredBooks.length > 0 ? filteredBooks[activeIndex % filteredBooks.length] : null;
  useEffect(() => {
    setCartNotice("");
  }, [currentBook?.isbn]);
  const moveBook = (step) => {
    if (filteredBooks.length < 2) return;
    setActiveIndex((index) => (index + step + filteredBooks.length) % filteredBooks.length);
  };

  return (
    <main className="oldleaf-page">
      <div className="oldleaf-home-scene">
        <StoreHeader cartCount={cartCount} />
        <div className="oldleaf-content">
          <BookshopHero
            onSelectBook={goToBook}
          />
        </div>
      </div>

      <div className="oldleaf-content">
          <section className="oldleaf-catalog" aria-labelledby="oldleaf-catalog-title" aria-busy={searching}>
          <div className="oldleaf-catalog-heading">
            <div>
              <p className="oldleaf-catalog-overline">The Old Leaf bookshop</p>
              <h2 id="oldleaf-catalog-title" className="heading-4">Browse the shelves</h2>
            </div>
          </div>

          <form className="oldleaf-search" onSubmit={submitSearch}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
            <span className="oldleaf-sr-only">Search by ISBN, title, author, category, or publisher</span>
            <input className="body-3" aria-label="Search books" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by title, ISBN, author, publisher, or category" />
            <button className="oldleaf-category button-sm" type="submit">Search</button>
          </form>
          <div className="oldleaf-category-row" aria-label="Book categories">
            {["All books", ...CATEGORIES].map((category) => (
              <button
                className={activeCategory === category ? "oldleaf-category button-sm active" : "oldleaf-category button-sm"}
                type="button"
                key={category}
                aria-pressed={activeCategory === category}
                onClick={() => {
                  setActiveCategory(category);
                  const term = category === "All books" ? "" : category;
                  setQuery(term);
                  runSearch(term);
                }}
              >
                {category}
              </button>
            ))}
          </div>
          {error && <p className="oldleaf-empty-state body-6" role="alert">{error}</p>}
          {currentBook ? (
            <div className="oldleaf-featured-layout">
              <article className="oldleaf-featured-copy" aria-live="polite" aria-atomic="true">
                <p className="oldleaf-featured-kicker">Featured from the shelves</p>
                <p className="oldleaf-featured-category">{currentBook.category}</p>
                <h3>{currentBook.title}</h3>
                <p className="oldleaf-featured-author">By {currentBook.authors.join(", ")}</p>
               <p className="oldleaf-featured-description">
                  ISBN {currentBook.isbn} · {currentBook.publisher}, {currentBook.publicationYear} · {currentBook.quantityAvailable > 0 ? "In stock" : "Out of stock"}
                </p>
                <div className="oldleaf-featured-purchase">
                  <span className="oldleaf-featured-price">{currentBook.sellingPrice}</span>
                  <button className="oldleaf-featured-add" type="button" onClick={() => addToCart(currentBook)}>
                    <IoAdd aria-hidden="true" /> Add to cart
                  </button>
                </div>
                {cartNotice && <p className="oldleaf-featured-notice body-6" role="alert">{cartNotice}</p>}
                <div className="oldleaf-featured-controls">
                  <span>{String(activeIndex + 1).padStart(2, "0")} <i /> {String(filteredBooks.length).padStart(2, "0")}</span>
                  <button type="button" onClick={() => moveBook(-1)} aria-label="Previous book" disabled={filteredBooks.length < 2}>←</button>
                  <button type="button" onClick={() => moveBook(1)} aria-label="Next book" disabled={filteredBooks.length < 2}>→</button>
                </div>
              </article>
              <BookStack books={filteredBooks} activeIndex={activeIndex} />
            </div>
          ) : !error ? (
            <p className="oldleaf-empty-state body-6">No books match this search. Try another title or category.</p>
          ) : null}
        </section>
      </div>
    </main>
  );
}

// The home screen loads all books from GET /books/search.
//  Customers and signed-out visitors can type in the search box to search
//  by ISBN, title, author, publisher or category in one field.
//  The matching book is shown with its category, authors, price, ISBN, publisher, 
// publication year and availability (in stock or out of stock).
