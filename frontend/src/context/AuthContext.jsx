import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState(localStorage.getItem("hid_lang") || "en");

  useEffect(() => {
    const t = localStorage.getItem("hid_token");
    if (!t) { setLoading(false); return; }
    api.get("/auth/me").then((r) => setUser(r.data)).catch(() => localStorage.removeItem("hid_token")).finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("hid_token", data.token);
    setUser(data.user);
    if (data.user.language) changeLang(data.user.language);
    return data.user;
  };

  const signup = async (full_name, email, password, role = "patient") => {
    const { data } = await api.post("/auth/signup", { full_name, email, password, language: lang, role });
    localStorage.setItem("hid_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("hid_token");
    setUser(null);
  };

  const changeLang = (l) => {
    setLang(l);
    localStorage.setItem("hid_lang", l);
  };

  const value = useMemo(
    () => ({ user, loading, login, signup, logout, lang, changeLang }),
    [user, loading, lang]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
