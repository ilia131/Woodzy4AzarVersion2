import { Suspense, cache, type ReactNode } from "react";
import { asMetadata, filteredCatalog, SEOJsonLd } from "@/lib/seo";
import Link from "next/link";
import { NewsletterForms } from "@/components/store-forms";
import type { Query } from "@/lib/types";
import Image from "next/image";
import { ArrowLeft, ArrowUpLeft, Armchair, Leaf, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Advantages, CategoryGrid, Heading, LinkButton, Picture, ProductGrid } from "@/components/storefront";
import { collection, first, siteSeo, suggestedCategories } from "@/lib/catalog";
import { createFavoriteLookup } from "@/features/favorites/lookup";

const homeSeo = cache((filtered: boolean) => siteSeo("home", filtered).catch(() => null));

export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  return asMetadata(await homeSeo(filteredCatalog(await searchParams)));
}

async function HomeStructuredData({ query }: { query: Promise<Query> }) {
  return <SEOJsonLd seo={await homeSeo(filteredCatalog(await query))}/>;
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="home-title">
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="hero-tag"><Sparkles size={16}/> مبلمان، دکور و هنر چیدمان</span>
          <h1 id="home-title">خانه‌ای گرم‌تر،<br/><em>با روح چوب.</em></h1>
          <p>از مبلمان نشیمن تا کوچک‌ترین جزئیات دکور، بافت‌های طبیعی و طرح‌های ماندگار را برای خانه‌تان کشف کنید.</p>
          <div className="actions"><LinkButton href="/products">مشاهده محصولات</LinkButton><LinkButton href="/categories" secondary>دسته‌بندی‌ها</LinkButton></div>
          <div className="hero-trust"><span><Leaf/> بافت طبیعی</span><span><Armchair/> طراحی کاربردی</span><span><ShieldCheck/> پشتیبانی خرید</span></div>
        </div>
        <div className="hero-visual"><Image className="picture" src="/images/hero.jpg" alt="نشیمن روشن با مبل کرم و میز چوبی" fill preload sizes="(max-width: 760px) 100vw, 480px"/><Link href="/categories/living" className="hero-caption"><span><small>مجموعه نشیمن</small><b>چیدمان گرم و آرام</b></span><ArrowUpLeft size={24}/></Link></div>
      </div>
    </section>
  );
}

function GridFallback({ categories = false }: { categories?: boolean }) {
  return <div aria-hidden="true" className={categories ? "category-grid home-grid-placeholder" : "product-grid home-grid-placeholder"}>
    {Array.from({ length: categories ? 6 : 4 }, (_, index) => <div key={index} />)}
  </div>;
}

async function HomeCategories() {
  try {
    return <CategoryGrid items={(await suggestedCategories()).slice(0, 6)}/>;
  } catch {
    return <p className="empty" role="status">دریافت دسته‌بندی‌ها موقتاً امکان‌پذیر نیست.</p>;
  }
}

async function ShelfContent({ path, favorites, optional = false, onlyFavorited = false }: {
  path: string;
  favorites: ReturnType<typeof createFavoriteLookup>;
  optional?: boolean;
  onlyFavorited?: boolean;
}) {
  try {
    const products = await collection(path);
    const items = onlyFavorited ? products.filter(item => (item.favorite_count ?? 0) > 0) : products;
    if (optional && !items.length) return null;
    const saved = await favorites(items.map(item => item.id)).catch(() => null);
    return <ProductGrid items={items} saved={saved}/>;
  } catch {
    return <p className="empty" role="status">دریافت محصولات این بخش موقتاً امکان‌پذیر نیست.</p>;
  }
}

function Shelf({ title, path, favorites, children }: {
  title: string;
  path: string;
  favorites: ReturnType<typeof createFavoriteLookup>;
  children: ReactNode;
}) {
  return <div className="container home-shelf">
    <Heading title={title}>{children}</Heading>
    <Suspense fallback={<GridFallback/>}><ShelfContent path={path} favorites={favorites}/></Suspense>
  </div>;
}

async function OptionalShelf({ title, path, favorites, onlyFavorited = false }: {
  title: string;
  path: string;
  favorites: ReturnType<typeof createFavoriteLookup>;
  onlyFavorited?: boolean;
}) {
  const content = await ShelfContent({ path, favorites, optional: true, onlyFavorited });
  if (!content) return null;
  return <section className="container home-shelf"><Heading title={title}/>{content}</section>;
}

async function HomeNewsletter({ query }: { query: Promise<Query> }) {
  return <NewsletterForms result={first((await query).store)}/>;
}

const optionalShelves = [
  ["پربازدیدترین محصولات", "products/most-viewed/"],
  ["محصولات تخفیف‌دار", "products/best-discounts/"],
  ["پرفروش‌ترین محصولات", "products/best-selling/"],
  ["بیشترین علاقه‌مندی‌ها", "products/most-favorited/"],
] as const;

export default function Home({ searchParams }: { searchParams: Promise<Query> }) {
  const favorites = createFavoriteLookup();
  return <>
    <Hero/>
    <Suspense fallback={null}><HomeStructuredData query={searchParams}/></Suspense>
    <Advantages/>
    <section className="container home-categories"><Heading kicker="دسته‌بندی‌ها" title="برای هر گوشه از خانه" text="از نشیمن تا اکسسوری، مجموعهٔ دلخواهتان را پیدا کنید."><LinkButton href="/categories" secondary>همه دسته‌بندی‌ها</LinkButton></Heading><Suspense fallback={<GridFallback categories/>}><HomeCategories/></Suspense></section>
    <section className="soft"><Shelf title="محصولات محبوب" path="products/popular/" favorites={favorites}><LinkButton href="/products?ordering=-score" secondary>مشاهده همه</LinkButton></Shelf></section>
    <section className="container seasonal-section"><div className="seasonal"><Picture src="/images/interior.jpg" sizes="(max-width: 1280px) 100vw, 1200px" alt="چیدمان نشیمن با بافت‌های طبیعی"/><div><h2>چیدمانی برای فصل تازه</h2><LinkButton href="/categories/living">مجموعهٔ نشیمن</LinkButton></div></div></section>
    <Shelf title="تازه‌های وودزی هوم" path="products/?ordering=-newest" favorites={favorites}><LinkButton href="/products?ordering=-newest" secondary>دیدن تازه‌ها</LinkButton></Shelf>
    {optionalShelves.map(([title, path]) => <Suspense key={path} fallback={<section className="container home-shelf" aria-hidden="true"><Heading title={title}/><GridFallback/></section>}>
      <OptionalShelf title={title} path={path} favorites={favorites} onlyFavorited={path === "products/most-favorited/"}/>
    </Suspense>)}
    <section className="soft"><div className="container home-story split"><Picture src="/images/table.jpg" sizes="(max-width: 760px) 100vw, 50vw" alt="میز چوبی در یک فضای نشیمن"/><div><span className="eyebrow">داستان وودزی هوم</span><h2>زیبایی در جزئیات پیدا می‌شود</h2><p>بافت، فرم و کاربرد را کنار هم می‌گذاریم تا انتخاب مبلمان برای زندگی روزمره ساده‌تر باشد.</p><LinkButton href="/about" secondary>درباره ما</LinkButton></div></div></section>
    <section id="lookbook" className="container lookbook"><Heading title="گالری چیدمان"/><div className="lookbook-grid">{["room", "chair", "table", "interior", "decor", "vase"].map(img => <Picture key={img} src={"/images/" + img + ".jpg"} sizes="(max-width: 760px) 33vw, 17vw" alt="نمونه‌ای از مبلمان و دکور خانه"/>)}</div></section>
    <section className="soft"><div className="container home-testimonials"><Heading title="نظر مشتریان"/><div className="empty"><PackageCheck size={23}/> برای دیدن نظرهای تأییدشده، بخش دیدگاه‌های محصول را باز کنید.<Link href="/products" className="inline-link">مشاهده محصولات <ArrowLeft size={16}/></Link></div></div></section>
    <section id="newsletter" className="container home-news"><div className="newsletter"><div><h2>خبرنامه و مشاوره چیدمان</h2><p>برای راهنمایی درباره انتخاب محصول، اطلاعات تماس را ببینید.</p><Suspense fallback={null}><HomeNewsletter query={searchParams}/></Suspense></div><LinkButton href="/about#contact">ارتباط با ما</LinkButton></div></section>
  </>;
}
