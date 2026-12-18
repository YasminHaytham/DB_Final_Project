const LOOKS = [
  { cover: "#ecebe6", accent: "#1a1a1a", motif: "grid" },
  { cover: "#f26b1d", accent: "#141414", motif: "circle" },
  { cover: "#efe6d4", accent: "#1f4fd6", motif: "diamond" },
  { cover: "#1f4a3a", accent: "#efe6d4", motif: "leaf" },
  { cover: "#c9b8ee", accent: "#f7d23e", motif: "circle" },
  { cover: "#1d4fd6", accent: "#f4f1ea", motif: "line" },
];

export function toBook(row, index) {
  const look = LOOKS[(parseInt(row.isbn.slice(-1), 10) || 0) % LOOKS.length];

  return {
    id: row.isbn,
    isbn: row.isbn,
    title: row.title,
    authors: row.authors || [],
    publisher: row.publisher,
    publicationYear: row.publication_year,
    sellingPrice: row.unit_price,
    category: row.category,
    quantityAvailable: row.quantity_available,
    cover: look.cover,
    accent: look.accent,
    motif: look.motif,
  };
}