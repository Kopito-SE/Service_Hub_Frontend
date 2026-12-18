import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import BusinessDetail from "./pages/BusinessDetail";
import Book from "./pages/Book";
import Pay from "./pages/Pay";
import MyBookings from "./pages/MyBookings";
import Notifications from "./pages/Notifications";
import Schedule from "./pages/Schedule";
import Account from "./pages/Account";
import { Login, Register, VerifyEmail, ForgotPassword, ResetPassword } from "./pages/AuthPages";

function NotFound() {
  return (
    <div className="container page">
      <h1>Page not found</h1>
      <p className="muted" style={{ marginTop: 12 }}>
        That address doesn’t lead anywhere. <Link to="/">Browse businesses</Link>.
      </p>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="businesses/:id" element={<BusinessDetail />} />
          <Route path="book/:businessId" element={<Book />} />
          <Route path="checkout/:checkoutId" element={<Pay />} />

          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />

          <Route element={<ProtectedRoute />}>
            <Route path="bookings" element={<MyBookings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="account" element={<Account />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
