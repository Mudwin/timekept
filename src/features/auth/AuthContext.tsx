import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import { clearAllCaches } from "../../lib/queryCache";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  session: Session | null;
  status: AuthStatus;
  signIn: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

interface AuthState {
  session: Session | null;
  status: AuthStatus;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SHARED_EMAIL = import.meta.env.VITE_SHARED_EMAIL;

const REQUIRED_INITIAL_RESPONSES = 2;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    session: null,
    status: "loading",
  });

  useEffect(() => {
    let active = true;
    let responses = 0;

    const apply = (nextSession: Session | null) => {
      if (!active) return;
      responses += 1;
      setAuthState({
        session: nextSession,
        status:
          responses >= REQUIRED_INITIAL_RESPONSES
            ? nextSession
              ? "authenticated"
              : "unauthenticated"
            : "loading",
      });
    };

    void supabase.auth.getSession().then(({ data }) => apply(data.session));

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "SIGNED_OUT") {
        clearAllCaches();
      }
      apply(nextSession);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: SHARED_EMAIL,
      password,
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    clearAllCaches();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session: authState.session,
      status: authState.status,
      signIn,
      signOut,
    }),
    [authState.session, authState.status, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth должен использоваться внутри <AuthProvider>");
  }
  return context;
}
