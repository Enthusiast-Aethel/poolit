import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";
import { TOKEN_KEY } from "../config";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY));

  // Restore the session on page refresh
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api.get("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = async (identifier, password) => {
    const { data } = await api.post("/auth/login", { identifier, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  };

  // used after a password change, which starts a fresh session
  const setSession = (token, nextUser) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
  };

  // Update user avatar (used by Account page)
  const setAvatar = (avatarUrl) => {
    setUser(prev => prev ? { ...prev, avatarUrl } : null);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      logout, 
      setSession, 
      setAvatar, 
      isAdmin: user?.role === "chairperson",
      isSuperAdmin: user?.isSuperAdmin === true,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
