import Link from "next/link";
import { Heart } from "lucide-react";
import { LogoutButton, RouteGate } from "@/features/auth/customer-auth";
import { Crumbs, Heading, LinkButton, ProductCard, ProductGrid } from "@/components/storefront";
import { collection, demo, favoriteProducts, first, number, recommendationsFromFavorites } from "@/lib/catalog";
import type { Query } from "@/lib/types";
export const metadata = { title: "علاقه‌مندی‌ها", robots: { index: false } };
export default async function FavoritesPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const page = Math.max(1, parseInt(first(query.page), 10) || 1);
  const { items, authenticated } = await favoriteProducts(page);
  const fromFavorites = authenticated && items.count ? await recommendationsFromFavorites() : [];
  const suggested = fromFavorites.length ? fromFavorites : await collection("products/recommended/");
  const content = <div className="container favorites-page">
    <Crumbs trail={[["علاقه‌مندی‌ها"]]}/>
    <section className="catalog-hero"><div><h1>علاقه‌مندی‌های من</h1><p>محصولاتی را که برای چیدمان خانه در نظر دارید اینجا مرور کنید.</p></div><Heart size={58} aria-hidden="true"/></section>
    {authenticated && <section className="favorites-layout">
      <div>{items.results.length ? <div className="favorite-grid">{items.results.map(p => <ProductCard key={p.id} product={p} remove/>)}</div> : <div className="empty">هنوز محصولی به علاقه‌مندی‌ها اضافه نشده است.</div>}
        {(items.next || items.previous) && <nav className="pagination" aria-label="صفحه‌بندی">{items.previous && <Link href={"?page=" + (page - 1)}>صفحه قبل</Link>}<span aria-current="page">{number.format(page)}</span>{items.next && <Link href={"?page=" + (page + 1)}>صفحه بعد</Link>}</nav>}
      </div>
      <aside className="filter-panel"><h2>خلاصه علاقه‌مندی‌ها</h2><p>{number.format(items.count)} محصول ذخیره‌شده</p><LinkButton href="/products" secondary>مرور محصولات</LinkButton>{!demo && <LogoutButton/>}</aside>
    </section>}
    <section className="related"><Heading title="محصولات پیشنهادی"/><ProductGrid items={suggested}/></section>
  </div>;
  return demo ? content : <RouteGate>{content}</RouteGate>;
}
