"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCartQuantityQuery, useChangeCartLineMutation, useSaveCartLineMutation } from "@/features/cart/api";
import { requestError } from "@/infrastructure/api/base-api";
import { useAppDispatch, useAppSelector } from "@/state/provider";
import { refreshSession, selectAuthInitialized, selectCurrentUser, selectIsAuthenticated } from "@/features/auth/state";
import { removeLine, setLine, type GuestLine } from "./state";

export function AddToCart({ line, inStock }: { line: Omit<GuestLine, "quantity">; inStock: boolean }) {
  const dispatch = useAppDispatch();
  const [saveCartLine] = useSaveCartLineMutation();
  const router = useRouter();
  const ready = useAppSelector(selectAuthInitialized);
  const authenticated = useAppSelector(selectIsAuthenticated);
  const cart = useAppSelector(state => state.guestCart);
  const [busy, setBusy] = useState(false);
  const blockedUntil = useRef(0);
  const inFlight = useRef(false);
  const previous = useRef<{ quantity: number; key: string } | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  return <form onSubmit={async event => {
    event.preventDefault();
    if (inFlight.current || Date.now() < blockedUntil.current || !ready || !cart.ready || !inStock) return;
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    blockedUntil.current = Date.now() + 350;
    if (!authenticated) {
      const current = cart.lines.find(item => item.id === line.id);
      if (!current && cart.lines.length >= 100) {
        setMessage("سبد به ظرفیت خود رسیده است.");
        return;
      }
      const total = (current?.quantity ?? 0) + quantity;
      if (total > 99) {
        setMessage("حداکثر تعداد این کالا در سبد مهمان ۹۹ است.");
        return;
      }
      dispatch(setLine({ ...line, quantity: total, key: crypto.randomUUID() }));
    } else {
      inFlight.current = true;
      setBusy(true);
      if (previous.current?.quantity !== quantity) previous.current = { quantity, key: crypto.randomUUID() };
      try {
        const result = await saveCartLine({ id: line.id, ...previous.current });
        if (result.error) {
          if ("status" in result.error && typeof result.error.status === "number" && result.error.status < 500) {
            previous.current = null;
            if (result.error.status === 401) await dispatch(refreshSession());
          }
          setMessage("message" in result.error && result.error.message ? result.error.message : requestError("NETWORK").message);
          return;
        }
        previous.current = null;
        router.refresh();
      } catch { setMessage("اتصال به فروشگاه ممکن نبود."); return; }
      finally { inFlight.current = false; setBusy(false); }
    }
    setMessage("محصول در سبد خرید ثبت شد");
  }}>
    <label>تعداد <input name="quantity" type="number" min="1" max="99" defaultValue="1" required/></label>
    <button className="button" disabled={!inStock || !ready || !cart.ready || busy}>{busy ? "در حال افزودن…" : "افزودن به سبد خرید"}</button>
    {message && <p className="store-toast" role="status">{message}</p>}
  </form>;
}

const number = new Intl.NumberFormat("fa-IR");

export function GuestCart({ children }: { children: ReactNode }) {
  const ready = useAppSelector(selectAuthInitialized);
  const authenticated = useAppSelector(selectIsAuthenticated);
  const cart = useAppSelector(state => state.guestCart);
  const dispatch = useAppDispatch();
  function setQuantity(line: GuestLine, quantity: number) {
    if (Number.isInteger(quantity) && quantity >= 1 && quantity <= 99 && quantity !== line.quantity) {
      dispatch(setLine({ ...line, quantity, key: crypto.randomUUID() }));
    }
  }
  if (!ready || !cart.ready) return <p role="status">در حال آماده‌سازی سبد…</p>;
  return <>
    {cart.lines.length > 0 && <section className="workspace-panel"><h2>کالاهای سبد مهمان</h2>
      <p>{authenticated ? "کالاهای باقی‌مانده هنگام ادامه خرید دوباره بررسی می‌شوند." : "قیمت و موجودی هنگام ادامه خرید از فروشگاه بررسی می‌شود."}</p>
      <ul className="guest-lines">{cart.lines.map(line => <li key={line.id}>
        <Link href={"/products/" + encodeURIComponent(line.slug)}>{line.title}</Link>
        <label>تعداد <input type="number" min={1} max={99} value={line.quantity} onChange={event => setQuantity(line, event.currentTarget.valueAsNumber)}/></label>
        <button type="button" className="chips-button" aria-label="افزایش تعداد" disabled={line.quantity >= 99} onClick={() => setQuantity(line, line.quantity + 1)}>+</button>
        <button type="button" className="chips-button" aria-label="کاهش تعداد" disabled={line.quantity <= 1} onClick={() => setQuantity(line, line.quantity - 1)}>−</button>
        <button type="button" className="chips-button" onClick={() => dispatch(removeLine(line.id))}>حذف کالا</button>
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
  const [saveCartLine] = useSaveCartLineMutation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const merging = useRef(false);
  async function merge() {
    if (merging.current) return;
    merging.current = true;
    setBusy(true);
    setError(false);
    try {
      for (const line of cart.lines) {
        if (line.key && !(await saveCartLine({ id: line.id, quantity: line.quantity, key: line.key })).error) dispatch(removeLine(line.id));
        else setError(true);
      }
      router.refresh();
    } catch { setError(true); }
    finally { merging.current = false; setBusy(false); }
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

export function CartLink() {
  const user = useAppSelector(selectCurrentUser);
  const lines = useAppSelector(state => state.guestCart.lines);
  const pathname = usePathname();
  const { currentData, refetch, isUninitialized } = useCartQuantityQuery(user?.id ?? 0, { skip: !user });
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (pathname !== lastPath.current && !isUninitialized && pathname.startsWith("/checkout/")) void refetch();
    lastPath.current = pathname;
  }, [pathname, isUninitialized, refetch]);
  const quantity = (currentData ?? 0) + lines.reduce((total, line) => total + line.quantity, 0);
  return <Link href="/checkout/cart" className="icon-button cart-link" aria-label={quantity ? "سبد خرید، " + number.format(quantity) + " کالا" : "سبد خرید"}>
    <ShoppingBag size={20}/>{quantity > 0 && <span className="cart-count" aria-hidden="true">{number.format(quantity)}</span>}
  </Link>;
}

export function CartLineControls({ id, quantity, available }: { id: number; quantity: number; available: boolean }) {
  const [change, { isLoading }] = useChangeCartLineMutation();
  const pending = useRef(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function update(next?: number) {
    if (pending.current) return;
    pending.current = true;
    setError("");
    setSaved(false);
    try {
      const result = await change({ id, quantity: next });
      if (result.error) setError("message" in result.error && result.error.message || "به‌روزرسانی سبد انجام نشد.");
      else setSaved(true);
    } finally { pending.current = false; }
  }
  return <form className="cart-controls" aria-busy={isLoading} onSubmit={event => {
    event.preventDefault();
    const next = Number(new FormData(event.currentTarget).get("quantity"));
    if (Number.isInteger(next) && next > 0 && next <= 2147483647) void update(next);
  }}>
    <label>تعداد <input key={quantity} name="quantity" type="number" min={1} max={2147483647} defaultValue={quantity} required/></label>
    <button className="chips-button" disabled={isLoading}>به‌روزرسانی</button>
    <button type="button" className="chips-button" disabled={isLoading || !available} aria-label="افزایش تعداد" onClick={() => void update(quantity + 1)}>+</button>
    <button type="button" className="chips-button" disabled={isLoading || quantity <= 1} aria-label="کاهش تعداد" onClick={() => void update(quantity - 1)}>−</button>
    <button type="button" className="chips-button" disabled={isLoading} onClick={() => void update()}>حذف کالا</button>
    {error && <p role="alert">{error}</p>}
    {saved && <p role="status">تغییرات ثبت شد.</p>}
  </form>;
}
