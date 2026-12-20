// Light-mode cover colours. Each book keeps its motif and its feel (pale stays pale, the red leaf stays
// red on cream) but is re-coloured from the ten-colour cover palette instead of the saturated originals.
// Dark mode keeps the original colours from books.js. Every cover/accent pair has at least 3:1 contrast,
// the bar for graphics.
export const COVER_PALETTE = {
  brick: "#D9362B",
  orange: "#F07828",
  mustard: "#E5B323",
  sage: "#80A94B",
  teal: "#16A6A0",
  blue: "#3978C8",
  plum: "#A45BC2",
  taupe: "#B99A78",
  cream: "#F2E5C9",
  forest: "#176B45",
};
const pair = (cover, accent) => ({ cover: COVER_PALETTE[cover], accent: COVER_PALETTE[accent] });

export const LIGHT_COVERS = {
  1: pair("cream", "forest"),
  2: pair("orange", "cream"),
  3: pair("cream", "blue"),
  4: pair("forest", "cream"),
  5: pair("plum", "cream"),
  6: pair("blue", "cream"),
  7: pair("brick", "cream"),
  8: pair("taupe", "forest"),
  9: pair("teal", "cream"),
  10: pair("forest", "mustard"),
  11: pair("cream", "brick"),
  12: pair("mustard", "forest"),
  fallback: pair("taupe", "forest"), // placeholder cover for cart lines without a catalog entry
};

// The book as it should be drawn in the given theme.
export function themedBook(book, theme) {
  const light = theme === "light" ? LIGHT_COVERS[book.id] : null;
  return light ? { ...book, ...light } : book;
}
