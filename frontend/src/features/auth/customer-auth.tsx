"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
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

export function AccountMenu() {
  const ready = useAppSelector(selectAuthInitialized);
  const user = useAppSelector(selectCurrentUser);
  if (!ready) return <span className="icon-button" aria-label="بررسی حساب"><UserRound size={20}/></span>;
  if (!user) return <Link href="/login" className="icon-button" aria-label="ورود به حساب"><UserRound size={20}/></Link>;
  return <details className="account-menu"><summary aria-label="حساب کاربری"><UserRound size={20}/></summary>
    <nav aria-label="منوی حساب">
      <strong>{user.first_name || "حساب من"}</strong><Link href="/account/dashboard">داشبورد</Link>
      <Link href="/account/orders">سفارش‌ها</Link><Link href="/addresses">آدرس‌ها</Link>
      <Link href="/favorites">علاقه‌مندی‌ها</Link><LogoutButton/>
    </nav>
  </details>;
}

export function CredentialsForm({ mode, next, admin = false }: { mode: "login" | "register"; next?: string; admin?: boolean }) {
  const registration = mode === "register";
  const destination = safeDestination(next, admin ? "/admin/overview" : "/account/dashboard");
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const busy = useAppSelector(state => state.auth.isLoading);
  const error = useAppSelector(state => state.auth.error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (registration) {
      if (await dispatch(registerUser(form))) router.replace("/login?registered=1&next=" + encodeURIComponent(destination));
    } else {
      await dispatch(loginUser(String(form.get("phone") ?? ""), String(form.get("password") ?? "")));
    }
  }
  return <form className="workspace-form" onSubmit={submit}>
    {error && <p role="alert">{error}</p>}
    <label>شماره موبایل<input name="phone" type="tel" autoComplete="username" maxLength={32} required/></label>
    {registration && <><label>نام<input name="first_name" autoComplete="given-name"/></label><label>نام خانوادگی<input name="last_name" autoComplete="family-name"/></label>
      <label>ایمیل<input name="email" type="email" autoComplete="email"/></label></>}
    <label>گذرواژه<input name="password" type={show ? "text" : "password"} autoComplete={registration ? "new-password" : "current-password"} required maxLength={128}/></label>
    {registration && <label>تکرار گذرواژه<input name="confirmation" type={show ? "text" : "password"} autoComplete="new-password" required maxLength={128}/></label>}
    <button className="chips-button" type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}</button>
    <button className="button" disabled={busy}>{busy ? "در حال ارسال…" : registration ? "ساخت حساب" : "ورود"}</button>
  </form>;
}

export function RenewSessionButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return <button className="chips-button" onClick={async () => {
    // With no cookie mutation, the action cannot replace a stale server-rendered panel.
    if (await dispatch(refreshSession()) === "unchanged") router.refresh();
  }}>تمدید نشست</button>;
}
