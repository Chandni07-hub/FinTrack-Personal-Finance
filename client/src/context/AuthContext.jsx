import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("dark-mode") === "enabled";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("dark-mode", "enabled");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("dark-mode", "disabled");
    }
  }, [darkMode]);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiFetch("/notifications?unreadOnly=true");
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore background badge failure
    }
  }, []);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch("/auth/me");
      setUser(data.user);
      if (typeof data.user?.preferences?.darkMode === "boolean" && !localStorage.getItem("dark-mode")) {
        setDarkMode(data.user.preferences.darkMode);
      }
      await refreshNotifications();
    } catch {
      setStoredToken(null);
      localStorage.removeItem("user");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    await refreshNotifications();
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    await refreshNotifications();
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("isLoggedIn");
    setUser(null);
    setUnreadCount(0);
  };

  const updateProfile = async (updates) => {
    const data = await apiFetch("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
    setUser(data.user);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data.user;
  };

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        darkMode,
        toggleDarkMode,
        unreadCount,
        setUnreadCount,
        refreshNotifications,
        login,
        register,
        logout,
        updateProfile,
        reloadSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
