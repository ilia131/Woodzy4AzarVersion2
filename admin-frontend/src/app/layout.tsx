import "@fontsource-variable/vazirmatn";
import "@/app/tokens.css";
import "@/app/globals.css";
import { AppProvider } from "@/state/provider";
import { hasSessionCookie } from "@/lib/session";
import type { ReactNode } from "react";

export const metadata = { title: "مدیریت وودزی هوم", robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: ReactNode }) {
  return <html lang="fa" dir="rtl"><body><AppProvider admin sessionPending={await hasSessionCookie()}>
    <header className="container workspace-heading"><strong>مدیریت وودزی هوم</strong></header>
    <main id="content">{children}</main>
  </AppProvider></body></html>;
}
