"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import { initializeAuth, refreshSession } from "@/features/auth/state";
import { restore } from "@/features/cart/state";
import { savedGuestLines } from "@/features/cart/storage";
import { makeStore, type AppStore, type AppDispatch, type RootState } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
const cartKey = "woodzy-guest-cart-v1";

function Bootstrap({ admin, store }: { admin: boolean; store: AppStore }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const cart = useAppSelector(state => state.guestCart);
  useEffect(() => {
    void dispatch(initializeAuth()).then(rotated => { if (rotated) router.refresh(); });
    const verify = () => {
      if (document.visibilityState === "visible" && store.getState().auth.isAuthenticated) {
        void dispatch(refreshSession()).then(rotated => { if (rotated) router.refresh(); });
      }
    };
    document.addEventListener("visibilitychange", verify);
    return () => document.removeEventListener("visibilitychange", verify);
  }, [dispatch, router, store]);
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

export function AppProvider({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const [{ store, initial }] = useState(() => {
    const store = makeStore();
    return { store, initial: store.getState() };
  });
  return <Provider store={store} serverState={initial}><Bootstrap admin={admin} store={store}/>{children}</Provider>;
}
