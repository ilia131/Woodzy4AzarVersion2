import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { Picture } from "@/shared/ui/storefront";
import type { Category } from "@/lib/types";

export function CategoryGrid({ items }: { items: Category[] }) {
  return items.length ? <div className="category-grid">{items.map(c => <Link prefetch={false} className="category-card" key={c.id} href={"/categories/" + encodeURIComponent(c.slug)}>
    <Picture src={c.image} alt=""/><div><h3>{c.name}</h3><ArrowUpLeft size={22}/></div>
  </Link>)}</div> : <div className="empty">دسته‌بندی پیدا نشد.</div>;
}
