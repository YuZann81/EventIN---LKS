import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { useAuth } from "./context/useAuth";
import EventDetail from "./features/events/EventDetail";
import EventDiscovery from "./features/events/EventDiscovery";
import MyTickets from "./features/tickets/MyTickets";
import { AUTH_EXPIRED_EVENT } from "./lib/api";

import "./App.css";

function homePath(role) {
  return role === "organizer" ? "/organizer" : "/participant";
}

function RoleGuard({ role }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={homePath(user.role)} replace />;
  }

  return <Outlet />;
}

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth();

  return <Navigate to={isAuthenticated ? homePath(user.role) : "/login"} replace />;
}

function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setErrors({});

    try {
      const data = isLogin
        ? await login({
            email: form.email,
            password: form.password,
          })
        : await register(form);

      navigate(homePath(data.user.role), { replace: true });
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="brand">
          eventin<span>.</span>
        </Link>

        <div className="auth-heading">
          <p className="eyebrow">EVENT MANAGEMENT PLATFORM</p>

          <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>

          <p>{isLogin ? "Sign in to continue to EventIn." : "Create an account to join events."}</p>
        </div>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <label>
              Full name
              <input name="name" value={form.name} onChange={updateField} placeholder="Your name" autoComplete="name" required />
              {errors.name && <small>{errors.name[0]}</small>}
            </label>
          )}

          <label>
            Email address
            <input name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" autoComplete="email" required />
            {errors.email && <small>{errors.email[0]}</small>}
          </label>

          <label>
            Password
            <input name="password" type="password" value={form.password} onChange={updateField} placeholder="Enter your password" autoComplete={isLogin ? "current-password" : "new-password"} minLength={isLogin ? undefined : 8} required />
            {errors.password && <small>{errors.password[0]}</small>}
          </label>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? "Don't have an account?" : "Already have an account?"} <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Register" : "Sign in"}</Link>
        </p>
      </section>
    </main>
  );
}

function Workspace() {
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
    <main className="workspace">
      <header className="topbar">
        <Link to="/" className="brand">
          eventin<span>.</span>
        </Link>

        <button type="button" className="secondary-button" onClick={handleLogout} disabled={loading}>
          {loading ? "Signing out..." : "Sign out"}
        </button>
      </header>

      <section className="welcome-card">
        <p className="eyebrow">YOUR WORKSPACE</p>

        <h1>Welcome, {user.name}</h1>

        <p>You are signed in to EventIn.</p>

        <div className="account-details">
          <div>
            <span>Account</span>
            <strong>{user.email}</strong>
          </div>

          <div>
            <span>Role</span>
            <strong className="role-label">{user.role}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const navigate = useNavigate();
  const { clearAuth } = useAuth();

  useEffect(() => {
    function handleAuthExpired() {
      clearAuth();
      navigate("/login", { replace: true });
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    };
  }, [clearAuth, navigate]);

  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route path="/login" element={<AuthPage mode="login" />} />

      <Route path="/register" element={<AuthPage mode="register" />} />

      <Route element={<RoleGuard role="participant" />}>
        <Route path="/participant" element={<EventDiscovery />} />
        <Route path="/participant/events/:slug" element={<EventDetail />} />
        <Route path="/participant/tickets" element={<MyTickets />} />
      </Route>

      <Route element={<RoleGuard role="organizer" />}>
        <Route path="/organizer" element={<Workspace />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
