/**
 * Authentication context for Adem$tore frontend.
 * Provides global authentication state and functions.
 */

import { createContext, useContext, useEffect, useState } from "react";
import { isAuthenticated, logout as authLogout, getUser, type User } from "../services/auth";

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  logout: () => void;
  login: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticatedState, setIsAuthenticatedState] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check authentication status and load user on mount
    setIsAuthenticatedState(isAuthenticated());
    setUser(getUser());
  }, []);

  const logout = () => {
    authLogout();
    setIsAuthenticatedState(false);
    setUser(null);
  };

  const login = () => {
    setIsAuthenticatedState(true);
    setUser(getUser());
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: isAuthenticatedState, user, logout, login }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
