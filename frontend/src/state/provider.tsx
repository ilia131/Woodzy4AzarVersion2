"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/infrastructure/query/client";
import { Provider, useDispatch, useSelector } from "react-redux";
import { initializeAuth, refreshSession } from "@/features/auth/state";
import { restore } from "@/features/cart/state";
import { savedGuestLines } from "@/features/cart/storage";
import { makeStore, type AppDispatch, type RootState } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
const cartKey = "woodzy-guest-cart-v1";

function Bootstrap({ admin }: { admin: boolean }) {
  const dispatch = useAppDispatch();
  const cart = useAppSelector(state => state.guestCart);
  useEffect(() => {
    void dispatch(initializeAuth());
  }, [dispatch]);
  useEffect(() => {
    const verify = () => {
      if (document.visibilityState === "visible") void dispatch(refreshSession("visibility"));
    };
    document.addEventListener("visibilitychange", verify);
    return () => document.removeEventListener("visibilitychange", verify);
  }, [dispatch]);
  useEffect(() => {
    if (admin) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(cartKey) ?? "[]");
      dispatch(restore(savedGuestLines(saved)));
    } catch { dispatch(restore([])); }
  }, [admin, dispatch]);
  useEffect(() => {
    if (admin || !cart.ready) return;
    try { localStorage.setItem(cartKey, JSON.stringify(cart.lines)); } catch {}
  }, [admin, cart]);
  return null;
}

export function AppProvider({ children, admin = false, sessionPending }: { children: ReactNode; admin?: boolean; sessionPending: boolean }) {
  const [{ store, initial, queryClient }] = useState(() => {
    const queryClient = createQueryClient();
    const store = makeStore(queryClient, sessionPending);
    return { store, initial: store.getState(), queryClient };
  });
  return <QueryClientProvider client={queryClient}><Provider store={store} serverState={initial}><Bootstrap admin={admin}/>{children}</Provider></QueryClientProvider>;
}
