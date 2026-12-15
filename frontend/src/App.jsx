import { BrowserRouter, Route, Routes } from "react-router-dom";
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

const pages = [
  ["/", Search], ["/login", Login], ["/signup", Signup], ["/profile", Profile],
  ["/orders", PastOrders], ["/admin/books/add", AddBook], ["/admin/books/modify", ModifyBook],
  ["/admin/orders", PendingOrders], ["/search", Search], ["/cart", Cart],
  ["/checkout", Checkout], ["/reports", Reports],
];

export default function App() {
  return <BrowserRouter><Routes>{pages.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}<Route path="/books/:bookId" element={<BookDetails />} /></Routes></BrowserRouter>;
}
