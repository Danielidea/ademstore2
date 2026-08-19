/**
 * Authentication service for Adem$tore frontend.
 * 
 * NOTE: For this MVP, we use localStorage to store the JWT token.
 * This is a simple compromise suitable for development/MVP.
 * For production with higher security requirements, consider using
 * HttpOnly cookies instead.
 */

const TOKEN_KEY = "access_token";
const USER_KEY = "user";

export type LoginRequest = {
  email: string;
  password: string;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

/**
 * Authenticate user with email and password.
 * Stores the JWT token in localStorage on success.
 */
export async function login(email: string, password: string): Promise<TokenResponse> {
  const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
  
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error("Identifiants incorrects.");
  }

  const data = await response.json() as TokenResponse;
  setToken(data.access_token);
  setUser(data.user);
  return data;
}

/**
 * Logout user by removing the token from localStorage.
 */
export function logout(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Get the stored JWT token from localStorage.
 */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Set the JWT token in localStorage.
 */
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Get the stored user from localStorage.
 */
export function getUser(): User | null {
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr) as User;
  } catch {
    return null;
  }
}

/**
 * Set the user in localStorage.
 */
export function setUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Check if user is authenticated (token exists).
 * NOTE: This only checks if a token exists, not if it's valid.
 * Token validation happens on API requests.
 */
export function isAuthenticated(): boolean {
  return getToken() !== null;
}
