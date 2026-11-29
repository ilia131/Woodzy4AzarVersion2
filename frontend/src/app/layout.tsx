
import type { Metadata } from "next";
import "@fontsource-variable/vazirmatn";
import "./tokens.css";
import "./globals.css";
import { AppProvider } from "@/state/provider";
import { Footer, Header } from "@/components/storefront";



export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <AppProvider>
          <a className="skip-link" href="#content">
            رفتن به محتوای اصلی
          </a>
          <Header />
          <main id="content">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
