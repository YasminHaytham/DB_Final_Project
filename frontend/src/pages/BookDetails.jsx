import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { IoArrowBack, IoAdd } from "react-icons/io5";
import BookCoverArt from "../components/BookCoverArt.jsx";
import StoreHeader from "../components/StoreHeader.jsx";
import { addToCart as addBookToCart, cartErrorMessage } from "../cart.js";
import { BOOKS } from "../data/books.js";
import { api } from "../api.js";
import { toBook } from "../toBook.js";
import usePageTitle from "../usePageTitle.js";
import "./BookDetails.css";

export default function BookDetails() {
  const { bookId } = useParams();
  const location = useLocation();
  const [book, setBook] = useState(() => BOOKS.find((item) => item.id === bookId) ?? null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api("/books/search?" + new URLSearchParams({ isbn: bookId }))
      .then((data) => { if (active) setBook(data.items[0] ? toBook(data.items[0]) : null); })
      .catch(() => { if (active) setBook(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [bookId]);
  usePageTitle(book?.title);
  const [cartCount, setCartCount] = useState(() => Number(localStorage.getItem("cart_count") || 0));
  const [added, setAdded] = useState(false);
  const [cartError, setCartError] = useState("");
  const [turning, setTurning] = useState(() => Boolean(location.state?.heroBookFlip));

  useEffect(() => {
    if (!turning) return undefined;
    // The last sheet starts 920ms in and runs 1560ms (see BookDetails.css), so the overlay stays up until ~2.5s.
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setTurning(false), quick ? 50 : 2600);
    return () => window.clearTimeout(timer);
  }, [turning]);

  const addToCart = async () => {
    setCartError("");
    try {
      setCartCount((await addBookToCart(book)).count);
      setAdded(true);
    } catch (error) {
      setCartError(cartErrorMessage(error));
    }
  };

  return (
    <main className="oldleaf-page">
      <StoreHeader cartCount={cartCount} />
      {turning && book && (
        <div className="oldleaf-page-turn" aria-hidden="true">
          {Array.from({ length: 5 }, (_, index) => <span className="oldleaf-flip-sheet" key={index} />)}
        </div>
      )}
      <div className="oldleaf-content oldleaf-details-content">
        <Link className="oldleaf-back-link body-6" to="/">
          <IoArrowBack aria-hidden="true" /> Back to the shelves
        </Link>
        {loading ? (
          <p className="body-6">Loading...</p>
        ) : book ? (
          <article className={turning ? "oldleaf-details-card oldleaf-details-enter" : "oldleaf-details-card"}>
            <div className="oldleaf-details-cover oldleaf-book-cover">
              <BookCoverArt book={book} />
            </div>
            <div className="oldleaf-details-copy">
              <p className="oldleaf-details-eyebrow caption-3">{book.category}</p>
              <h1 className="heading-4">{book.title}</h1>
              <p className="oldleaf-details-authors body-3">By {book.authors.join(", ")}</p>
              <p className="oldleaf-details-price title-1">{book.sellingPrice}</p>
              <button className="oldleaf-details-add button-sm" type="button" onClick={addToCart}>
                <IoAdd aria-hidden="true" /> {added ? "Added to cart" : "Add to cart"}
              </button>
              {cartError && <p className="oldleaf-details-notice body-6" role="alert">{cartError}</p>}
              <dl className="oldleaf-book-facts">
                <div><dt>ISBN</dt><dd>{book.isbn}</dd></div>
                <div><dt>Title</dt><dd>{book.title}</dd></div>
                <div><dt>Author{book.authors.length > 1 ? "s" : ""}</dt><dd>{book.authors.join(", ")}</dd></div>
                <div><dt>Publisher</dt><dd>{book.publisher}</dd></div>
                <div><dt>Publication year</dt><dd>{book.publicationYear}</dd></div>
                <div><dt>Selling price</dt><dd>{book.sellingPrice}</dd></div>
                <div><dt>Category</dt><dd>{book.category}</dd></div>
                <div><dt>Availability</dt><dd>{book.quantityAvailable == null ? "Availability to be confirmed" : book.quantityAvailable > 0 ? "In stock" : "Out of stock"}</dd></div>
              </dl>
            </div>
          </article>
        ) : (
          <section className="oldleaf-details-missing">
            <h1 className="heading-5">We couldn’t find that book.</h1>
            <p className="body-6">It may have moved from this shelf.</p>
            <Link className="oldleaf-details-add button-sm" to="/">Browse books</Link>
          </section>
        )}
      </div>
    </main>
  );
}

// When a logged-in customer presses "Add to cart" on the search or details screen,
//  the screen sends the book's ISBN to POST /cart/items.
//  The server adds one copy to the customer's cart, or increases the quantity
//  if the book is already there, and the cart icon count goes up. If the user isn't logged
//  in they are sent to the login screen.
//  If the server refuses, its message is shown.
