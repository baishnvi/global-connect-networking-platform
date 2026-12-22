import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../lib/axios";
import { AuthContext } from "./auth";

const TOKEN_KEY = "token";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Restore the session on first load / after a refresh by validating the
  // stored token against the backend instead of blindly trusting it.
  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setToken(null);
      setUser(null);
      setInitializing(false);
      return null;
    }

    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
      setToken(storedToken);
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setInitializing(false);
    }
  }, [clearSession]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // The axios interceptor fires this when a token expires or becomes invalid.
  useEffect(() => {
    const handleLogout = () => clearSession();
    window.addEventListener("auth:logout", handleLogout);
    return () => window.removeEventListener("auth:logout", handleLogout);
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/api/auth/login", { email, password });
    if (!data?.token) throw new Error("Login response did not include a token");
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const { data } = await api.post("/api/auth/register", { name, email, password });
    if (!data?.token) throw new Error("Signup response did not include a token");
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Stateless JWT: logging out locally is enough even if the call fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => ({ ...(prev || {}), ...nextUser }));
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      updateUser,
      refreshUser: loadUser,
    }),
    [user, token, initializing, login, register, logout, updateUser, loadUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
