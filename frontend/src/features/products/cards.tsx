import Link from "next/link";
import { Picture } from "@/shared/ui/storefront";
import { FavoriteButton } from "@/features/favorites/button";
import { favoriteIds, number, toman } from "@/lib/catalog";
import type { Product } from "@/lib/types";

export function ProductCard({ product, remove = false }: { product: Product; remove?: boolean }) {
  return <article className="product-card">
    <div className="product-image"><Link prefetch={false} href={"/products/" + encodeURIComponent(product.slug)} aria-label={product.title}><Picture src={product.main_image} alt={product.title}/></Link>
      <FavoriteButton id={product.id} remove={remove}/>
      {Number(product.discount_percentage) > 0 && <span className="sale">{number.format(Number(product.discount_percentage))}٪ تخفیف</span>}
    </div>
    <div className="product-copy"><h3><Link prefetch={false} href={"/products/" + encodeURIComponent(product.slug)}>{product.title}</Link></h3><p>{product.short_description}</p>
      <div className="price-line"><strong>{toman(product.effective_price)}</strong>{product.discount_price && <s>{toman(product.price)}</s>}</div>
      {!product.in_stock && <span className="availability">ناموجود</span>}
    </div>
  </article>;
}
export async function ProductGrid({ items }: { items: Product[] }) {
  const saved = await favoriteIds(items.map(p => p.id));
  return items.length ? <div className="product-grid">{items.map(p => <ProductCard key={p.id} product={p} remove={saved.has(p.id)}/>)}</div> : <div className="empty">محصولی برای نمایش پیدا نشد.</div>;
}
