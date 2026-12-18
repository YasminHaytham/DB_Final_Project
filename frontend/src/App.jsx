import { BrowserRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute.jsx";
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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* anyone can open these */}
        <Route path="/" element={<Search />} />
        <Route path="/search" element={<Search />} />
        <Route path="/books/:bookId" element={<BookDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* logged-in users only */}
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><PastOrders /></ProtectedRoute>} />
        <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />

        {/* admin only */}
        <Route path="/admin/books/add" element={<ProtectedRoute adminOnly><AddBook /></ProtectedRoute>} />
        <Route path="/admin/books/modify" element={<ProtectedRoute adminOnly><ModifyBook /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute adminOnly><PendingOrders /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute adminOnly><Reports /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}