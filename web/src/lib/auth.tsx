"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { AuthResponse, UserDto } from "./types";

interface AuthCtx {
  user: UserDto | null;
  providerId: number | null;
  loading: boolean;
  saveAuth: (res: AuthResponse) => void;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  providerId: null,
  loading: true,
  saveAuth: () => {},
  logout: () => {},
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [providerId, setProviderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const saveAuth = (res: AuthResponse) => {
    localStorage.setItem("doodhsetu_token", res.token);
    setUser(res.user);
    setProviderId(res.providerId ?? null);
  };

  const logout = () => {
    localStorage.removeItem("doodhsetu_token");
    setUser(null);
    setProviderId(null);
  };

  const refresh = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("doodhsetu_token") : null;
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api<AuthResponse>("/api/me");
      saveAuth(res);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <Ctx.Provider value={{ user, providerId, loading, saveAuth, logout, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
