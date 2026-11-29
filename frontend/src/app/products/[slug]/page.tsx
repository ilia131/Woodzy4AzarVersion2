import { Suspense } from "react";
import { asMetadata, SEOJsonLd } from "@/lib/seo";
import { AddToCart } from "@/features/cart/guest-cart";
import { notFound } from "next/navigation";
import { Gallery } from "@/features/products/gallery";
import { Crumbs, FavoriteButton, Heading, ProductGrid } from "@/components/storefront";
import { category, collection, favoriteIds, first, number, product, reviews, toman, priceInToman } from "@/lib/catalog";
import type { Product, Query } from "@/lib/types";
import Link from "next/link";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const tabs = [["details", "مشخصات"], ["reviews", "دیدگاه‌ها"], ["care", "نگهداری"], ["guarantee", "ضمانت"]];
export async function generateMetadata({ params }: Props) {
  const item = await product((await params).slug);
  return asMetadata(item?.seo);
}
async function ProductRecommendations({ slug, similar = false }: { slug: string; similar?: boolean }) {
  const title = similar ? "محصولات مشابه" : "محصولات مکمل و مرتبط";
  try {
    const items = await collection("products/" + encodeURIComponent(slug) + (similar ? "/similar/" : "/related/"), slug);
    if (similar && !items.length) return null;
    return <section className="related"><Heading title={title}/><ProductGrid items={items} saved={await favoriteIds(items.map(item => item.id)).catch(() => null)}/></section>;
  } catch {
    return <section className="related"><Heading title={title}/><p className="empty" role="status">دریافت پیشنهادها موقتاً امکان‌پذیر نیست.</p></section>;
  }
}

async function ProductReviews({ item }: { item: Product }) {
  const comments = await reviews(item.id).catch(() => null);
  if (!comments) return <p className="empty" role="status">دریافت دیدگاه‌ها موقتاً امکان‌پذیر نیست.</p>;
  return comments.length ? <ul>{comments.map(review => <li key={review.id}><strong>{review.title}</strong><p>{review.comment}</p><p>{number.format(review.rating)} از ۵</p>{review.replies.map(reply => <blockquote key={reply.id}><strong>پاسخ فروشگاه</strong><p>{reply.comment}</p></blockquote>)}</li>)}</ul> : <p>هنوز دیدگاه تأییدشده‌ای ثبت نشده است.</p>;
}

async function ProductFavorite({ id }: { id: number }) {
  const favorites = await favoriteIds([id]).catch(() => null);
  if (!favorites) return <p role="status">وضعیت علاقه‌مندی موقتاً در دسترس نیست.</p>;
  const saved = favorites.has(id);
  return <><FavoriteButton id={id} remove={saved}/><span>{saved ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}</span></>;
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const item = await product(slug);
  if (!item) notFound();
  const query = await searchParams;
  const tab = first(query.tab);
  const cartStatus = first(query.cart);
  const active = tabs.some(t => t[0] === tab) ? tab : "details";
  const group = await category(item.category).catch(() => undefined);
  const gallery = item.main_image && !item.gallery.some(i => i.image === item.main_image)
    ? [{ id: 0, image: item.main_image, position: 0, alt_text: item.main_image_alt_text || item.title }, ...item.gallery] : item.gallery;
  return <div className="container product-page">
    <Crumbs trail={[["محصولات", "/products"], ...(group ? [[group.name, "/categories/" + encodeURIComponent(group.slug)] as [string, string]] : []), [item.title]]}/>
    <section className="product-detail">
      <Gallery key={item.slug} images={gallery} title={item.title}/>
      <div className="product-info"><span className="eyebrow">{group?.name}</span><h1>{item.title}</h1><p>{item.short_description}</p>
        <div className="detail-rating">{item.review_count && item.average_rating != null ? `${number.format(item.average_rating)} از ۵ · ${number.format(item.review_count)} دیدگاه` : "بدون امتیاز ثبت‌شده"}</div>
        <div className="price-line"><strong>{toman(item.effective_price)}</strong>{item.discount_price && <s>{toman(item.price)}</s>}</div>
        <p className={item.in_stock ? "in-stock" : "availability"}>{item.in_stock ? "موجود" : "ناموجود"}</p>
        <div className="detail-actions">
          <AddToCart line={{ id: item.id, slug: item.slug, title: item.title, unitPriceToman: priceInToman(item.effective_price) }} inStock={item.in_stock}/>
          {cartStatus && <p role="status">{cartStatus === "saved" ? "محصول در سبد خرید ثبت شد." : cartStatus === "demo" ? "سبد خرید پس از اتصال به فروشگاه فعال می‌شود." : "ثبت در سبد خرید ممکن نبود. موجودی و تعداد را بررسی کنید."}</p>}
        </div>
        <div className="product-favorite"><Suspense fallback={null}><ProductFavorite id={item.id}/></Suspense></div>
        <dl><dt>شناسه محصول</dt><dd dir="ltr">{item.sku}</dd></dl>
      </div>
    </section>
    <section className="detail-tabs" id="product-details"><nav aria-label="اطلاعات محصول">{tabs.map(([id, label]) => <Link key={id} prefetch={false} href={"?tab=" + id + "#product-details"} aria-current={active === id ? "page" : undefined}>{label}</Link>)}</nav>
      {active === "details" && <p>{item.description || item.short_description}</p>}
      {active === "reviews" && <Suspense fallback={<p role="status">در حال دریافت دیدگاه‌ها…</p>}><ProductReviews item={item}/></Suspense>}
      {active === "reviews" && <Link className="inline-link" href={"/account/activity?product=" + item.id}>ثبت دیدگاه</Link>}
      {["care", "guarantee"].includes(active) && <p>برای دریافت جزئیات این بخش، <Link className="inline-link" href="/about#contact">با فروشگاه تماس بگیرید.</Link></p>}
    </section>
    <Suspense fallback={null}><ProductRecommendations slug={slug}/></Suspense>
    <Suspense fallback={null}><ProductRecommendations slug={slug} similar/></Suspense>
    <SEOJsonLd seo={item.seo}/>
  </div>;
}
