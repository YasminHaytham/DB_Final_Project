import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Profile from "./pages/Profile.jsx";
import PastOrders from "./pages/PastOrders.jsx";
import AddBook from "./pages/AddBook.jsx";
import ModifyBook from "./pages/ModifyBook.jsx";
import PendingOrders from "./pages/PendingOrders.jsx";
import Search from "./pages/Search.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Reports from "./pages/Reports.jsx";
import BookDetails from "./pages/BookDetails.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";
import RequireSession from "./components/RequireSession.jsx";
import { getSession } from "./auth.js";

function Storefront({ children }) {
  return getSession().isAdmin ? <Navigate to="/admin/orders" replace /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* anyone can open these */}
        <Route path="/" element={<Storefront><Search /></Storefront>} />
        <Route path="/search" element={<Storefront><Search /></Storefront>} />
        <Route path="/books/:bookId" element={<Storefront><BookDetails /></Storefront>} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* logged-in users only */}
        <Route path="/profile" element={<Profile />} />
        <Route path="/orders" element={<PastOrders />} />
        <Route path="/cart" element={<RequireSession role="customer"><Cart /></RequireSession>} />
        <Route path="/checkout" element={<Checkout />} />

        {/* admin only */}
        <Route path="/admin/books/add" element={<AddBook />} />
        <Route path="/admin/books/modify" element={<ModifyBook />} />
        <Route path="/admin/orders" element={<PendingOrders />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </BrowserRouter>
  );
}
