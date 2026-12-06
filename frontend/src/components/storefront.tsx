import Link from "next/link";
import Image from "next/image";
import { CartLink } from "@/features/cart/guest-cart";
import { AccountMenu } from "@/features/auth/customer-auth";
import { HeaderSearch } from "@/features/search/header-search";
import { Heart, Instagram, Leaf, Menu, PackageCheck, Search, ShieldCheck } from "lucide-react";
import { demo } from "@/lib/catalog";

const navigation = [
  ["صفحه نخست", "/"], ["همه محصولات", "/products"], ["دسته‌بندی‌ها", "/categories"],
  ["نشیمن", "/categories/living"], ["درباره ما", "/about"],
];

function Brand() {
  const logoPath = process.env.WOODZY_LOGO_PATH;
  if (logoPath?.startsWith("/") && !logoPath.startsWith("//")) {
    return <Link href="/" className="brand" aria-label="WoodzyHome، صفحه نخست"><Image className="official-brand" src={logoPath} width={199} height={40} alt="WoodzyHome" unoptimized/></Link>;
  }
  return <Link href="/" className="brand" aria-label="WoodzyHome، صفحه نخست">
    <span className="monogram" aria-hidden="true">WH</span>
    <span><b>WOODZY HOME</b><small>FURNITURE & INTERIORS</small></span>
  </Link>;
}
export function Header() {
  return <header className="header">
    <div className="announcement"><Leaf size={14}/> {demo ? "پیش‌نمایش فروشگاه · کاتالوگ نمایشی" : "طراحی برای زندگی، ساخته‌شده برای ماندن"} <span aria-hidden="true">✦</span></div>
    <div className="container header-main">
      <Brand/>
      <HeaderSearch/>
      <div className="header-tools"><AccountMenu/><Link href="/favorites" className="icon-button" aria-label="علاقه‌مندی‌ها"><Heart size={20}/></Link><CartLink/></div>
    </div>
    <nav className="header-nav" aria-label="منوی اصلی"><div className="container nav-inner">
      {navigation.map(([name, href]) => <Link key={href} href={href} prefetch={href === "/about" ? false : undefined}>{name}</Link>)}
    </div><details className="mobile-nav"><summary><Menu size={18}/> منو</summary><div>{navigation.map(([name, href]) => <Link key={href} href={href} prefetch={href === "/about" ? false : undefined}>{name}</Link>)}<AccountMenu mobile/></div></details></nav>
  </header>;
}
export function Footer() {
  return <footer className="footer"><div className="container">
    <div className="footer-main"><div><Brand/><p>مبلمان و اشیایی برای خانه‌هایی که داستان خودشان را دارند.</p>
        <div className="mt-5 flex flex-col gap-2">
          <h3>پشتیبانی مشتریان</h3>
          <a href="tel:09352505353" dir="rtl" className="flex items-center gap-2 transition-colors hover:text-green-600">
            <span aria-hidden="true">☎</span>
            <span dir="ltr">0935 250 5353</span>
          </a>
        </div></div>
      <div><h3>فروشگاه</h3><Link href="/products">همه محصولات</Link><Link href="/categories">دسته‌بندی‌ها</Link><Link href="/favorites">علاقه‌مندی‌ها</Link></div>
      <div><h3>وودزی هوم</h3><Link prefetch={false} href="/about">درباره ما</Link><Link prefetch={false} href="/about#contact">تماس و نمایشگاه</Link><Link prefetch={false} href="/about#faq">پرسش‌های متداول</Link></div>
      <div><h3>الهام برای خانه</h3><Link prefetch={false} href="/#lookbook"><Instagram size={17}/> گالری چیدمان</Link><Link href="/search"><Search size={17}/> جست‌وجوی محصولات</Link></div>
      <div className="footer-trust">
  <a
    referrerPolicy="origin"
    target="_blank"
    rel="noopener noreferrer"
    href="https://trustseal.enamad.ir/?id=8953813&Code=dy9C0iv9hpteOkV5ClzIvfXaF7S1MACI"
  >
    <img
      referrerPolicy="origin"
      src="https://trustseal.enamad.ir/logo.aspx?id=8953813&Code=dy9C0iv9hpteOkV5ClzIvfXaF7S1MACI"
      alt="نماد اعتماد الکترونیکی وودزی هوم"
      loading="lazy"
      decoding="async"
      width="100"
      height="100"
    />
  </a>
</div>
    </div><div className="footer-bottom"><span>تمام حقوق برای وودزی هوم محفوظ است.</span><b dir="ltr">WOODZY HOME</b></div>
  </div></footer>;
}
export function Advantages() {
  return <div className="advantages"><div className="container advantages-inner">
    <span><Leaf/> متریال باکیفیت</span><span><PackageCheck/> بسته‌بندی امن</span><span><ShieldCheck/> پشتیبانی خرید</span>
  </div></div>;
}

export { Crumbs, LinkButton, Picture, Heading } from "@/shared/ui/storefront";
export { ProductCard, ProductGrid } from "@/features/products/cards";
export { CategoryGrid } from "@/features/categories/grid";
export { FavoriteButton } from "@/features/favorites/button";
