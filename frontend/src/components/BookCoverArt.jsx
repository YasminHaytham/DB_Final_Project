import LeafMark from "./LeafMark.jsx";

export default function BookCoverArt({ book, className = "" }) {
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
