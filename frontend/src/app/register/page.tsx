import Link from "next/link";
import { CredentialsForm, RouteGate } from "@/features/auth/customer-auth";
import { Panel } from "@/components/workspace";
import { first } from "@/lib/catalog";
import { safeDestination } from "@/lib/redirect-path";
import type { Query } from "@/lib/types";
export const metadata = { title: "ثبت‌نام", robots: { index: false, follow: false } };
export default async function Register({ searchParams }: { searchParams: Promise<Query> }) {
  const next = safeDestination(first((await searchParams).next));
  return <RouteGate guest destination={next}><div className="container auth-screen"><Panel title="ساخت حساب وودزی هوم">
    <CredentialsForm mode="register" next={next}/>
    <Link href={"/login?next=" + encodeURIComponent(next)}>ورود</Link>
  </Panel></div></RouteGate>;
}
