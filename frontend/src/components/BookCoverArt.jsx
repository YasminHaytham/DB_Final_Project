import LeafMark from "./LeafMark.jsx";
import { themedBook } from "../data/covers.js";
import { useTheme } from "../theme.js";

export default function BookCoverArt({ book: source, className = "" }) {
  const book = themedBook(source, useTheme());
  return (
    <div
      className={"oldleaf-cover-art oldleaf-cover-art-" + book.motif + " " + className}
      style={{ "--book-cover": book.cover, "--book-accent": book.accent }}
      aria-hidden="true"
    >
      <div className="oldleaf-cover-frame" />
      <LeafMark className="oldleaf-cover-leaf" />
      <span className="oldleaf-cover-line" />
    </div>
  );
}
