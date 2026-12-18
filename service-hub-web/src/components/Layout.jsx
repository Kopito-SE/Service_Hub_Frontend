import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { notifications } from "../api/endpoints";

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#0f6f5c" d="M4 6h24v7a3 3 0 0 0 0 6v7H4v-7a3 3 0 0 0 0-6z" />
      <path d="M10 16h12" stroke="#f4a92e" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 4.5" />
    </svg>
  );
}

function useUnreadCount(enabled) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }
    let stop = false;
    const load = () =>
      notifications
        .list()
        .then((items) => !stop && setCount(items.filter((n) => !n.is_read).length))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    const onChange = () => load();
    window.addEventListener("notifications:changed", onChange);
    return () => {
      stop = true;
      clearInterval(timer);
      window.removeEventListener("notifications:changed", onChange);
    };
  }, [enabled]);
  return count;
}

export default function Layout() {
  const { isAuthed, logout } = useAuth();
  const navigate = useNavigate();
  const unread = useUnreadCount(isAuthed);

  const onLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link to="/" className="brand">
            <BrandMark />
            Service Hub
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Explore
            </NavLink>
            {isAuthed ? (
              <>
                <NavLink to="/bookings">My bookings</NavLink>
                <NavLink to="/schedule">Staff schedule</NavLink>
              </>
            ) : null}
          </nav>
          <div className="header-actions">
            {isAuthed ? (
              <>
                <Link to="/notifications" className="bell" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7z" />
                    <path d="M10 20a2 2 0 0 0 4 0" />
                  </svg>
                  {unread ? <span className="count">{unread > 9 ? "9+" : unread}</span> : null}
                </Link>
                <NavLink to="/account" className="btn ghost sm">
                  Account
                </NavLink>
                <button className="btn secondary sm" onClick={onLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn secondary sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn sm">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">Service Hub. Book local services and pay with M-Pesa.</div>
      </footer>
    </>
  );
}
