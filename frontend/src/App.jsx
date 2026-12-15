import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { useAuth } from "./context/useAuth";
import EventDetail from "./features/events/EventDetail";
import EventDiscovery from "./features/events/EventDiscovery";
import OrganizerDashboard from "./features/organizer/OrganizerDashboard";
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

function validateAuthForm(form, isLogin) {
  const errors = {};

  if (!isLogin) {
    const name = form.name.trim();

    if (!name) {
      errors.name = ["Name is required."];
    } else if (name.length > 255) {
      errors.name = ["Name must not exceed 255 characters."];
    }
  }

  const email = form.email.trim();

  if (!email) {
    errors.email = ["Email is required."];
  } else if (email.length > 255) {
    errors.email = ["Email must not exceed 255 characters."];
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["Please enter a valid email address."];
  }

  if (!form.password) {
    errors.password = ["Password is required."];
  } else if (!isLogin && form.password.length < 8) {
    errors.password = ["Password must be at least 8 characters."];
  }

  return errors;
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
  const [showPassword, setShowPassword] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setErrors({});

    const validationErrors = validateAuthForm(form, isLogin);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);

    try {
      const credentials = {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
      };

      const data = isLogin
        ? await login({
            email: credentials.email,
            password: credentials.password,
          })
        : await register(credentials);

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

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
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

            <div className="password-input">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={updateField}
                placeholder="Enter your password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                minLength={isLogin ? undefined : 8}
                required
              />

              <button
                type="button"
                className="password-visibility-button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M3 3L21 21M10.6 10.6a3 3 0 004.2 4.2M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a14 14 0 01-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.5 0 2.8-.4 4-1"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                )}
              </button>
            </div>

            {!isLogin && <span className="password-hint">Minimum 8 characters.</span>}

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
        <Route path="/organizer" element={<OrganizerDashboard />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
