"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useSaveCartLineMutation } from "@/features/cart/api";
import { ApiError } from "@/infrastructure/api/browser-api";
import { useAppDispatch, useAppSelector } from "@/state/provider";
import { refreshSession, selectAuthInitialized, selectIsAuthenticated } from "@/features/auth/state";
import { removeLine, setLine, type GuestLine } from "./state";

export function AddToCart({ line, inStock }: { line: Omit<GuestLine, "quantity">; inStock: boolean }) {
  const dispatch = useAppDispatch();
  const { mutateAsync: saveCartLine } = useSaveCartLineMutation();
  const router = useRouter();
  const ready = useAppSelector(selectAuthInitialized);
  const authenticated = useAppSelector(selectIsAuthenticated);
  const cart = useAppSelector(state => state.guestCart);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  return <form onSubmit={async event => {
    event.preventDefault();
    if (busy) return;
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    if (!authenticated) {
      if (!cart.lines.some(item => item.id === line.id) && cart.lines.length >= 100) {
        setMessage("سبد به ظرفیت خود رسیده است.");
        return;
      }
      dispatch(setLine({ ...line, quantity }));
    } else {
      setBusy(true);
      try {
        await saveCartLine({ id: line.id, quantity });
        router.refresh();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await dispatch(refreshSession());
        setMessage(error instanceof ApiError ? error.message : new ApiError("NETWORK").message);
        return;
      }
      finally { setBusy(false); }
    }
    setMessage("محصول در سبد خرید ثبت شد");
  }}>
    <label>تعداد <input name="quantity" type="number" min="1" max="99" defaultValue="1" required/></label>
    <button className="button" disabled={!inStock || !ready || !cart.ready || busy}>افزودن به سبد خرید</button>
    {message && <p className="store-toast" role="status">{message}</p>}
  </form>;
}

const number = new Intl.NumberFormat("fa-IR");

export function GuestCart({ children }: { children: ReactNode }) {
  const ready = useAppSelector(selectAuthInitialized);
  const authenticated = useAppSelector(selectIsAuthenticated);
  const cart = useAppSelector(state => state.guestCart);
  const dispatch = useAppDispatch();
  const sessionError = useAppSelector(state => state.auth.sessionUnavailable ? state.auth.error : null);
  if (!ready && sessionError) return <p role="alert">{sessionError} <button className="chips-button" onClick={() => void dispatch(refreshSession())}>تلاش دوباره</button></p>;
  if (!ready || !cart.ready) return <p role="status">در حال آماده‌سازی سبد…</p>;
  return <>
    {cart.lines.length > 0 && <section className="workspace-panel"><h2>کالاهای سبد مهمان</h2>
      <p>{authenticated ? "کالاهای باقی‌مانده هنگام ادامه خرید دوباره بررسی می‌شوند." : "قیمت و موجودی هنگام ادامه خرید از فروشگاه بررسی می‌شود."}</p>
      <ul className="guest-lines">{cart.lines.map(line => <li key={line.id}>
        <Link href={"/products/" + encodeURIComponent(line.slug)}>{line.title}</Link>
        <label>تعداد <input type="number" min={1} max={99} value={line.quantity} onChange={event => {
          const quantity = event.currentTarget.valueAsNumber;
          if (Number.isInteger(quantity) && quantity >= 1 && quantity <= 99) dispatch(setLine({ ...line, quantity }));
        }}/></label>
        <button className="chips-button" onClick={() => dispatch(removeLine(line.id))}>حذف کالا</button>
      </li>)}</ul>
      {cart.lines.every(line => line.unitPriceToman !== undefined)
        ? <p>جمع تقریبی سبد مهمان: {number.format(cart.lines.reduce((total, line) => total + (line.unitPriceToman ?? 0) * line.quantity, 0))} تومان</p>
        : <p>جمع سبد پس از تأیید قیمت کالاها در مرحلهٔ بعد مشخص می‌شود.</p>}
      <CheckoutButton/>
    </section>}
    {authenticated ? children : cart.lines.length === 0 && <p className="empty">سبد خرید خالی است.</p>}
    <Link href="/products">مرور محصولات</Link>
  </>;
}

export function CheckoutButton() {
  const authenticated = useAppSelector(selectIsAuthenticated);
  return <Link className="button" href={authenticated ? "/checkout" : "/login?next=/checkout"}>ادامه خرید</Link>;
}

export function ReconcileCart({ children }: { children: ReactNode }) {
  const cart = useAppSelector(state => state.guestCart);
  const dispatch = useAppDispatch();
  const { mutateAsync: saveCartLine } = useSaveCartLineMutation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function merge() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      for (const line of cart.lines) {
        try {
          await saveCartLine({ id: line.id, quantity: line.quantity, merge: true });
          dispatch(removeLine(line.id));
        } catch { setError(true); }
      }
      router.refresh();
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  if (!cart.ready || busy) return <p role="status">در حال بررسی سبد خرید…</p>;
  if (cart.lines.length) return <section className="workspace-panel">
    <h2>انتقال سبد مهمان</h2><p>پیش از ثبت سفارش، کالاهای سبد مهمان را به حساب اضافه کنید.</p>
    {error && <p role="alert">برخی کالاها منتقل نشدند. در سبد مهمان تعداد و موجودی آن‌ها را بررسی کنید.</p>}
    <button className="button" onClick={() => void merge()}>انتقال کالاها و ادامه</button>
    <Link href="/checkout/cart">ویرایش سبد مهمان</Link>
  </section>;
  return children;
}
