import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { tokenStore } from "../api/client";
import { auth as authApi } from "../api/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => tokenStore.get());

  useEffect(() => tokenStore.subscribe(() => setState(tokenStore.get())), []);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    tokenStore.set({ access: data.access, refresh: data.refresh, email });
  }, []);

  const logout = useCallback(async () => {
    const { refresh } = tokenStore.get();
    try {
      if (refresh) await authApi.logout(refresh);
    } catch {
      /* clear the local session regardless */
    }
    tokenStore.clear();
  }, []);

  const value = useMemo(
    () => ({ isAuthed: Boolean(state.access && state.refresh), email: state.email || "", login, logout }),
    [state, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
