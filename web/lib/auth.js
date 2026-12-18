"use client";
// Who is logged in, for every page. On load we try the refresh cookie, so a reload keeps you logged in.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, authApi, refreshSession, setAccessToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: "loading" | "authenticated" | "guest"
  const [session, setSession] = useState({ status: "loading", user: null, organizations: [] });

  const loadMe = useCallback(async () => {
    const me = await api("/me");
    setSession({ status: "authenticated", user: me.user, organizations: me.organizations });
    return me;
  }, []);

  useEffect(() => {
    refreshSession()
      .then(loadMe)
      .catch(() => setSession({ status: "guest", user: null, organizations: [] }));
  }, [loadMe]);

  const login = useCallback(async (credentials) => {
    const data = await authApi("/login", { method: "POST", body: credentials });
    setAccessToken(data.accessToken);
    return loadMe();
  }, [loadMe]);

  const signup = useCallback(async (details) => {
    const data = await authApi("/signup", { method: "POST", body: details });
    setAccessToken(data.accessToken);
    return loadMe();
  }, [loadMe]);

  const logout = useCallback(async () => {
    await authApi("/logout", { method: "POST" }).catch(() => {});
    setAccessToken(null);
    setSession({ status: "guest", user: null, organizations: [] });
  }, []);

  return (
    <AuthContext.Provider value={{ ...session, login, signup, logout, reload: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// For pages that need a login: sends guests to /login and brings them back afterwards.
export function useRequireAuth() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (auth.status === "guest") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [auth.status, pathname, router]);

  return auth;
}
