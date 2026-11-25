import "@fontsource-variable/vazirmatn";
import "@/app/tokens.css";
import "@/app/globals.css";
import { AppProvider } from "@/state/provider";
import type { ReactNode } from "react";

export const metadata = { title: "مدیریت وودزی هوم", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="fa" dir="rtl"><body><AppProvider admin>
    <header className="container workspace-heading"><strong>مدیریت وودزی هوم</strong></header>
    <main id="content">{children}</main>
  </AppProvider></body></html>;
}
