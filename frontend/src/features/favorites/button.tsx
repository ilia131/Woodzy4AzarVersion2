import { Heart } from "lucide-react";
import { saveFavorite } from "@/app/actions";
import { favoriteIds } from "@/lib/catalog";

export async function FavoriteButton({ id, remove }: { id: number; remove?: boolean }) {
  const saved = remove ?? (await favoriteIds([id])).has(id);
  return <form action={saveFavorite} className="favorite-control">
    <input name="product" type="hidden" value={id}/><input name="remove" type="hidden" value={String(saved)}/>
    <button className="icon-button" aria-pressed={saved} aria-label={saved ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}><Heart size={18} fill={saved ? "currentColor" : "none"}/></button>
  </form>;
}
