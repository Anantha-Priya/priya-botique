"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { AuthChangeEvent, AuthError, Session, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";

interface AuthRequiredContextValue {
  isAuthenticated: boolean;
  isAuthReady: boolean;
  requireAuthentication: (returnTo: string) => Promise<boolean>;
}

const AuthRequiredContext = createContext<AuthRequiredContextValue | null>(null);

export function AuthRequiredProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [returnTo, setReturnTo] = useState("/");

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let authEventReceived = false;

    const setStoreOwner = (userId: string | null) => {
      useCartStore.getState().setOwner(userId);
      useWishlistStore.getState().setOwner(userId);
    };

    void supabase.auth.getUser().then((result: {
      data: { user: User | null };
      error: AuthError | null;
    }) => {
      if (active && !authEventReceived) {
        const user = !result.error ? result.data.user : null;
        setIsAuthenticated(Boolean(user));
        setIsAuthReady(true);
        setStoreOwner(user?.id ?? null);
      }
    }).catch(() => {
      if (active && !authEventReceived) {
        setIsAuthenticated(false);
        setIsAuthReady(true);
        setStoreOwner(null);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((
      event: AuthChangeEvent,
      session: Session | null,
    ) => {
      if (event === "INITIAL_SESSION") {
        authEventReceived = true;
        const user = session?.user ?? null;
        setIsAuthenticated(Boolean(user));
        setIsAuthReady(true);
        setStoreOwner(user?.id ?? null);
      } else if (event === "SIGNED_OUT") {
        authEventReceived = true;
        setIsAuthenticated(false);
        setIsAuthReady(true);
        setStoreOwner(null);
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        authEventReceived = true;
        const user = session?.user ?? null;
        setIsAuthenticated(Boolean(user));
        setIsAuthReady(true);
        setStoreOwner(user?.id ?? null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const requireAuthentication = useCallback(async (path: string) => {
    try {
      const { data, error } = await createClient().auth.getUser();
      if (!error && data.user) {
        setIsAuthenticated(true);
        setIsAuthReady(true);
        return true;
      }
    } catch {
      // Fail closed when the current user cannot be verified.
    }

    setIsAuthenticated(false);
    setIsAuthReady(true);
    setReturnTo(path.startsWith("/") && !path.startsWith("//") ? path : "/");
    setIsDialogOpen(true);
    return false;
  }, []);

  const encodedReturnTo = encodeURIComponent(returnTo);

  return (
    <AuthRequiredContext.Provider value={{ isAuthenticated, isAuthReady, requireAuthentication }}>
      {children}
      <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[100] bg-brand-charcoal/55 backdrop-blur-sm data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-brand-champagne/70 bg-[#F7F3EC] p-7 text-[#292522] shadow-2xl outline-none sm:p-9">
            <Dialog.Close
              aria-label="Close sign-in dialog"
              className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-[#292522]/65 transition hover:bg-[#6D263B]/10 hover:text-[#6D263B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D263B]"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6D263B]">
              PRIYA&apos;S BOUTIQUE
            </p>
            <Dialog.Title className="mt-3 font-heading text-3xl font-medium text-[#292522]">
              Sign in to continue
            </Dialog.Title>
            <Dialog.Description className="mt-3 text-sm leading-6 text-[#292522]/75">
              Sign in to use your shopping bag and wishlist. Your selected product will be waiting when you return.
            </Dialog.Description>
            <div className="mt-7 grid gap-3">
              <Link
                href={`/login?next=${encodedReturnTo}`}
                onClick={() => setIsDialogOpen(false)}
                className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#6D263B] px-5 text-sm font-semibold text-white transition hover:bg-[#6D263B]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A572]"
              >
                Sign in
              </Link>
              <Link
                href={`/register?next=${encodedReturnTo}`}
                onClick={() => setIsDialogOpen(false)}
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#6D263B]/35 bg-white/55 px-5 text-sm font-semibold text-[#6D263B] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A572]"
              >
                Create account
              </Link>
            </div>
            <p className="mt-5 text-center text-xs text-[#292522]/55">
              A more personal shopping experience, beautifully kept.
            </p>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </AuthRequiredContext.Provider>
  );
}

export function useAuthRequired() {
  const context = useContext(AuthRequiredContext);
  if (!context) {
    throw new Error("useAuthRequired must be used within AuthRequiredProvider.");
  }
  return context;
}
