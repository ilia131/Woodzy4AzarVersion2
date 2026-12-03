import { SearchForm } from "./search-form";
import { CatalogFilters } from "@/features/products/catalog-filters";
import Link from "next/link";
import { Search } from "lucide-react";
import { categories, categoryChildren, first, number, popularSearches, products, queryParams, recentSearches, suggestedCategories } from "@/lib/catalog";
import type { Category, Query } from "@/lib/types";
import { Crumbs, Heading, Picture, ProductGrid } from "./storefront";

export async function CatalogView({ path, query, selected, search = false }: { path: string; query: Query; selected?: Category; search?: boolean }) {
  const selectedQuery = selected ? { ...query, category: selected.slug } : query;
  const [groups, list, children, suggestions, terms, recent] = await Promise.all([selected ? [] : categories(), products(selectedQuery, search), selected ? categoryChildren(selected.slug) : [], search ? suggestedCategories() : [], search ? popularSearches() : [], search ? recentSearches() : []]);
  const phrase = first(query.q);
  const title = search ? "نتایج جست‌وجو" : selected?.name ?? "همه محصولات";
  const params = queryParams(selectedQuery);
  const page = Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1);
  const pageHref = (position: number) => {
    const copy = new URLSearchParams(params);
    copy.set("page", String(position));
    return path + "?" + copy.toString();
  };

  return <div className={`container catalog-page ${search ? "search-page" : selected ? "category-page" : "all-products-page"}`}>
    <Crumbs trail={selected ? [["دسته‌بندی‌ها", "/categories"], [title]] : [[title]]}/>
    <section className={`catalog-hero ${selected ? "category-hero" : ""}`}>
      <div><h1>{title}</h1><p>{search ? "نام محصول یا دسته‌بندی دلخواهتان را وارد کنید." : selected?.description || "مبلمان، میز، صندلی و جزئیات دکور را برای خانه‌تان مرور کنید."}</p>
      {search && <SearchForm action="/search" className="search-form" label="عبارت جست‌وجو"
        value={phrase} required placeholder="مثلاً صندلی چوبی" icon={<Search size={19}/>}/>}
      {children.length > 0 && <div className="chips">{children.map(c => <Link key={c.id} href={"/categories/" + encodeURIComponent(c.slug)}>{c.name}</Link>)}</div>}</div>
      {selected && <Picture src={selected.image} alt=""/>}
    </section>
    <CatalogFilters path={path} phrase={search ? phrase : undefined}
      clearPath={search && phrase ? "/search?q=" + encodeURIComponent(phrase) : path}
      summary={`${search && phrase ? `«${phrase}» · ` : ""}${number.format(list.count)} محصول`}
      currency={process.env.STORE_CURRENCY === "IRT" ? "تومان" : "ریال"}
      groups={selected ? undefined : groups.map(group => ({ slug: group.slug, name: group.name }))}
      filters={{
        ordering: first(query.ordering), category: first(query.category),
        minPrice: first(query.min_price), maxPrice: first(query.max_price),
        inStock: first(query.in_stock) === "true",
      }}>
        <div id="catalog-results"><ProductGrid items={list.results}/>
          {(list.next || list.previous) && <nav className="pagination" aria-label="صفحه‌بندی">{list.previous && <Link href={pageHref(page - 1)}>صفحه قبل</Link>}<span aria-current="page">{number.format(page)}</span>{list.next && <Link href={pageHref(page + 1)}>صفحه بعد</Link>}</nav>}
        </div>
    </CatalogFilters>
    {search && recent.length > 0 && <section className="search-related"><Heading title="جست‌وجوهای اخیر شما"/><div className="chips">{recent.map(({ term }) => <Link key={term} href={"/search?q=" + encodeURIComponent(term)}>{term}</Link>)}</div></section>}
    {search && terms.length > 0 && <section className="search-related"><Heading title="جست‌وجوهای محبوب"/><div className="chips">{terms.map(({ term }) => <Link key={term} href={"/search?q=" + encodeURIComponent(term)}>{term}</Link>)}</div></section>}
    {search && suggestions.length > 0 && <section className="search-related"><Heading title="دسته‌های مرتبط"/><div className="chips">{suggestions.map(c => <Link key={c.id} href={"/categories/" + encodeURIComponent(c.slug)}>{c.name}</Link>)}</div></section>}
  </div>;
}
