"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import { ValidatedField, useFormValidation } from "@/components/validated-form";
import { useSaveCartLineMutation } from "@/features/cart/api";
import { fieldError } from "@/lib/form-validation";
import type { Field } from "@/features/operations";
import { requestError } from "@/infrastructure/api/base-api";
import { useAppDispatch, useAppSelector } from "@/state/provider";
import { refreshSession, selectAuthInitialized, selectIsAuthenticated } from "@/features/auth/state";
import { removeLine, setLine, type GuestLine } from "./state";

const quantityField: Field = { name: "quantity", label: "تعداد", type: "number", min: 1, max: 99, value: 1, required: true };

export function AddToCart({ line, inStock }: { line: Omit<GuestLine, "quantity">; inStock: boolean }) {
  const dispatch = useAppDispatch();
  const [saveCartLine] = useSaveCartLineMutation();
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
  const form = useFormValidation([quantityField], "product-cart");
  return <form noValidate onChange={form.change} aria-busy={busy} onSubmit={async event => {
    event.preventDefault();
    if (busy) return;
    const data = form.validate(event.currentTarget);
    if (!data) return;
    const quantity = Number(data.get("quantity"));
    if (!authenticated) {
      if (!cart.lines.some(item => item.id === line.id) && cart.lines.length >= 100) {
        setMessage("سبد به ظرفیت خود رسیده است.");
        return;
      }
      dispatch(setLine({ ...line, quantity }));
    } else {
      setBusy(true);
      try {
        const result = await saveCartLine({ id: line.id, quantity });
        if (result.error) {
          if ("status" in result.error && result.error.status === 401) await dispatch(refreshSession());
          setMessage("message" in result.error && result.error.message ? result.error.message : requestError("NETWORK").message);
          return;
        }
        router.refresh();
      } catch { setMessage("اتصال به فروشگاه ممکن نبود."); return; }
      finally { setBusy(false); }
    }
    setMessage("محصول در سبد خرید ثبت شد");
  }}>
    <ValidatedField field={form.rules[0]} formId={form.formId} error={form.errors.quantity}/>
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
  if (!ready || !cart.ready) return <p role="status">در حال آماده‌سازی سبد…</p>;
  return <>
    {cart.lines.length > 0 && <section className="workspace-panel"><h2>کالاهای سبد مهمان</h2>
      <p>{authenticated ? "کالاهای باقی‌مانده هنگام ادامه خرید دوباره بررسی می‌شوند." : "قیمت و موجودی هنگام ادامه خرید از فروشگاه بررسی می‌شود."}</p>
      <ul className="guest-lines">{cart.lines.map(line => <li key={line.id}>
        <Link href={"/products/" + encodeURIComponent(line.slug)}>{line.title}</Link>
        <GuestQuantity line={line}/>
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

function GuestQuantity({ line }: { line: GuestLine }) {
  const dispatch = useAppDispatch();
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  return <label>تعداد
    <input type="number" min={1} max={99} value={draft ?? line.quantity} aria-label="تعداد"
      aria-invalid={!!error || undefined} aria-describedby={error ? errorId : undefined}
      onChange={event => {
        const value = event.currentTarget.value;
        const data = new FormData();
        data.set(quantityField.name, value);
        const feedback = fieldError(quantityField, data);
        setError(feedback);
        setDraft(feedback ? value : null);
        if (!feedback) dispatch(setLine({ ...line, quantity: Number(value) }));
      }}/>
    {error && <small id={errorId} className="field-error" role="alert">{error}</small>}
  </label>;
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
  async function merge() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      for (const line of cart.lines) {
        if (!(await saveCartLine({ id: line.id, quantity: line.quantity, merge: true })).error) dispatch(removeLine(line.id));
        else setError(true);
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
