"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ValidatedForm } from "@/components/validated-form";
import type { Field } from "@/features/operations";
import { UserRound } from "lucide-react";
import { safeDestination } from "@/lib/redirect-path";
import { useAppDispatch, useAppSelector } from "@/state/provider";
import { loginUser, logoutUser, refreshSession, registerUser, selectAuthInitialized, selectCurrentUser, selectIsAuthenticated } from "@/features/auth/state";

export function RouteGate({ children, guest = false, destination, admin = false }: { children: ReactNode; guest?: boolean; destination?: string; admin?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const ready = useAppSelector(selectAuthInitialized);
  const verified = useAppSelector(selectIsAuthenticated);
  const error = useAppSelector(state => state.auth.error);
  const unavailable = useAppSelector(state => state.auth.sessionUnavailable);
  const dispatch = useAppDispatch();
  const fallback = admin ? "/admin/overview" : "/account/dashboard";
  useEffect(() => {
    if (!ready) return;
    if (guest && verified) router.replace(safeDestination(destination, fallback));
    else if (!guest && !verified && !error) {
      const next = safeDestination(pathname + window.location.search, fallback);
      router.replace("/login?next=" + encodeURIComponent(next));
    }
  }, [ready, guest, verified, router, destination, fallback, pathname, error]);
  if (error && ((!ready && unavailable) || (!guest && ready && !verified))) return <p role="alert">{error} <button onClick={() => void dispatch(refreshSession())}>تلاش دوباره</button></p>;
  return ready && guest !== verified ? children : <p className="container" role="status">در حال بررسی نشست…</p>;
}

export function LogoutButton({ admin = false }: { admin?: boolean }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const busy = useAppSelector(state => state.auth.isLoading);
  return <button type="button" className="chips-button" disabled={busy} onClick={async () => {
    if (await dispatch(logoutUser())) {
      router.replace(admin ? "/login" : "/");
    }
  }}>خروج از حساب</button>;
}

function AccountLinks() {
  const user = useAppSelector(selectCurrentUser);
  return user ? <>
    <strong>{user.first_name || "حساب من"}</strong><Link href="/account/dashboard">داشبورد</Link>
    <Link href="/account/orders">سفارش‌ها</Link><Link href="/addresses">آدرس‌ها</Link>
    <Link href="/favorites">علاقه‌مندی‌ها</Link><LogoutButton/>
  </> : <><Link href="/login">ورود</Link><Link href="/register">ثبت‌نام</Link></>;
}

export function AccountMenu({ mobile = false }: { mobile?: boolean }) {
  const ready = useAppSelector(selectAuthInitialized);
  if (!ready) return mobile ? null : <span className="icon-button" aria-label="بررسی حساب"><UserRound size={20}/></span>;
  if (mobile) return <div className="mobile-account"><AccountLinks/></div>;
  return <details className="account-menu"><summary className="icon-button" aria-label="حساب کاربری"><UserRound size={20}/></summary>
    <nav aria-label="منوی حساب"><AccountLinks/></nav>
  </details>;
}

export function CredentialsForm({ mode, next, admin = false }: { mode: "login" | "register"; next?: string; admin?: boolean }) {
  const registration = mode === "register";
  const destination = safeDestination(next, admin ? "/admin/overview" : "/account/dashboard");
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const passwordType = show ? undefined : "password";
  const fields: Field[] = [{ name: "phone", label: "شماره موبایل", type: "tel", autoComplete: "username", required: true }];
  if (registration) fields.push(
    { name: "first_name", label: "نام", autoComplete: "given-name" },
    { name: "last_name", label: "نام خانوادگی", autoComplete: "family-name" },
    { name: "email", label: "ایمیل", type: "email", autoComplete: "email" },
  );
  fields.push({ name: "password", label: "گذرواژه", type: passwordType, autoComplete: registration ? "new-password" : "current-password", required: true });
  if (registration) fields.push({ name: "confirmation", label: "تکرار گذرواژه", type: passwordType, autoComplete: "new-password", required: true });
  return <ValidatedForm fields={fields} registration={registration} label={registration ? "ساخت حساب" : "ورود"} submit={async form => {
    if (!registration) return dispatch(loginUser(String(form.get("phone") ?? ""), String(form.get("password") ?? "")));
    const result = await dispatch(registerUser(form));
    if (result.registered) router.replace("/login?registered=1&next=" + encodeURIComponent(destination));
    return result;
  }}>
    <button className="chips-button" type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}</button>
  </ValidatedForm>;
}

export function RenewSessionButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return <button className="chips-button" onClick={async () => {
    // With no cookie mutation, the action cannot replace a stale server-rendered panel.
    if (await dispatch(refreshSession()) === "unchanged") router.refresh();
  }}>تمدید نشست</button>;
}
