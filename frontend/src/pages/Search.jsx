import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoAdd } from "react-icons/io5";
import BookshopHero from "../components/BookshopHero.jsx";
import BookCoverArt from "../components/BookCoverArt.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { CATEGORIES } from "../data/books.js";
import { api } from "../api.js";
import { toBook } from "../toBook.js";
import "./Search.css";
import { useAuth } from "../AuthContext.jsx";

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

export <p className="oldleaf-featured-description">{currentBook.description}</p>default function Search() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [cartCount, setCartCount] = useState(() => Number(localStorage.getItem("cart_count") || 0));
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All books");
  const [activeIndex, setActiveIndex] = useState(0);
  const [books, setBooks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/books/search")
      .then((data) => setBooks(data.items.map(toBook)))
      .catch((err) => setError(err.message));
  }, []);

  const goToBook = useCallback((bookId) => navigate("/books/" + bookId, { state: { heroBookFlip: true } }), [navigate]);
  const filteredBooks = useMemo(() => books.filter((book) => {
    const matchesCategory = activeCategory === "All books" || book.category === activeCategory;
    const searchable = [book.isbn, book.title, book.authors.join(" "), book.publisher, book.category].join(" ").toLowerCase();
    return matchesCategory && searchable.includes(query.trim().toLowerCase());
  }),[books, activeCategory, query]);

  useEffect(() => setActiveIndex(0), [activeCategory, query]);
  useEffect(() => {
    if (filteredBooks.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % filteredBooks.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [filteredBooks.length]);

  const addToCart = async () => {
  if (!auth.isLoggedIn) {
    navigate("/login");
    return;
  }
  try {
    await api("/cart/items", { //asks the backend to add this book to the logged-in customer's cart
      method: "POST",
      body: { isbn: currentBook.isbn, quantity: 1 },
    });
    setCartCount((count) => {
      const next = count + 1;
      localStorage.setItem("cart_count", String(next));
      return next;
    });
  } catch (err) {
    setError(err.message);
  }
};

  const currentBook = filteredBooks.length > 0 ? filteredBooks[activeIndex % filteredBooks.length] : null;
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
            categories={CATEGORIES}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />
        </div>
      </div>

      <div className="oldleaf-content">
        <section className="oldleaf-catalog" aria-labelledby="oldleaf-catalog-title">
          <div className="oldleaf-catalog-heading">
            <div>
              <p className="oldleaf-catalog-overline">The Old Leaf bookshop</p>
              <h2 id="oldleaf-catalog-title" className="heading-4">Browse the shelves</h2>
            </div>
          </div>

          <label className="oldleaf-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
            <span className="oldleaf-sr-only">Search by ISBN, title, author, category, or publisher</span>
            <input className="body-3" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search books" />
          </label>

          <div className="oldleaf-category-row" aria-label="Book categories">
            <button className={activeCategory === "All books" ? "oldleaf-category button-sm active" : "oldleaf-category button-sm"} type="button" aria-pressed={activeCategory === "All books"} onClick={() => setActiveCategory("All books")}>All books</button>
            {CATEGORIES.map((category) => (
              <button className={activeCategory === category ? "oldleaf-category button-sm active" : "oldleaf-category button-sm"} type="button" key={category} aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
                {category}
              </button>
            ))}
          </div>
          {error && <p className="oldleaf-empty-state body-6">{error}</p>}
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
                  <button className="oldleaf-featured-add" type="button" onClick={addToCart}>
                    <IoAdd aria-hidden="true" /> Add to cart
                  </button>
                </div>
                <div className="oldleaf-featured-controls">
                  <span>{String(activeIndex + 1).padStart(2, "0")} <i /> {String(filteredBooks.length).padStart(2, "0")}</span>
                  <button type="button" onClick={() => moveBook(-1)} aria-label="Previous book" disabled={filteredBooks.length < 2}>←</button>
                  <button type="button" onClick={() => moveBook(1)} aria-label="Next book" disabled={filteredBooks.length < 2}>→</button>
                </div>
              </article>
              <BookStack books={filteredBooks} activeIndex={activeIndex} />
            </div>
          ) : (
            <p className="oldleaf-empty-state body-6">No books match this search. Try another title or category.</p>
          )}
        </section>
      </div>
    </main>
  );
}

// The home screen loads all books from GET /books/search.
//  The customer or admin can type in the search box to search
//  by ISBN, title, author, publisher or category, or press a category button.
//  The matching book is shown with its category, authors, price, ISBN, publisher, 
// publication year and availability (in stock or out of stock).