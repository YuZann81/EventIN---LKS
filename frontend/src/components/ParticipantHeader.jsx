import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";

export default function ParticipantHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/participant" className="site-brand">
          eventin<span>.</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/participant" end>
            Discover
          </NavLink>

          <NavLink to="/participant/tickets">My tickets</NavLink>
        </nav>

        <div className="header-account">
          <span className="header-user">{user?.name}</span>
          <button type="button" className="text-button" onClick={handleLogout} disabled={loading}>
            {loading ? "Signing out" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
