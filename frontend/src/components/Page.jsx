import StoreHeader from "./StoreHeader.jsx";

export default function Page({ title, children }) {
  const cartCount = Number(localStorage.getItem("cart_count") || 0);

  return (
    <div>
      <StoreHeader cartCount={cartCount} />
      <main style={{ maxWidth: "900px", margin: "0 auto", padding: "24px" }}>
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}