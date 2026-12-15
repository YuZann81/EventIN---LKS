import { createContext, useContext, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("eventin_user"));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("eventin_token"));

  const [user, setUser] = useState(readStoredUser);

  function saveAuth(data) {
    localStorage.setItem("eventin_token", data.token);
    localStorage.setItem("eventin_user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  }

  async function login(credentials) {
    const data = await api("/auth/login", {
      method: "POST",
      body: credentials,
      token: null,
    });

    saveAuth(data);
    return data;
  }

  async function register(payload) {
    const data = await api("/auth/register", {
      method: "POST",
      body: payload,
      token: null,
    });

    saveAuth(data);
    return data;
  }

  async function logout() {
    try {
      if (token) {
        await api("/auth/logout", {
          method: "POST",
          token,
        });
      }
    } finally {
      localStorage.removeItem("eventin_token");
      localStorage.removeItem("eventin_user");
      setToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
