import Link from "next/link";
import { CredentialsForm, RouteGate } from "@/features/auth/customer-auth";
import { Panel } from "@/components/workspace";
import { first } from "@/lib/catalog";
import { safeDestination } from "@/lib/redirect-path";
import type { Query } from "@/lib/types";

export const metadata = { title: "ورود", robots: { index: false, follow: false } };
export default async function Login({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const next = safeDestination(first(query.next));
  return <RouteGate guest destination={next}><div className="container auth-screen"><Panel title="ورود به وودزی هوم">
    {(next === "/checkout" || next.startsWith("/checkout/")) && <p>برای ادامه خرید و ثبت سفارش، ابتدا وارد حساب کاربری خود شوید.</p>}
    {query.registered === "1" && <p role="status">حساب ایجاد شد. وارد شوید.</p>}
    <CredentialsForm mode="login" next={next}/>
    <Link href={"/register?next=" + encodeURIComponent(next)}>ثبت‌نام</Link>{" · "}
    <Link href="/forgot-password">فراموشی گذرواژه</Link>
  </Panel></div></RouteGate>;
}
