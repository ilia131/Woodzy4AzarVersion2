"use client";

import { useActionState } from "react";
import { Heart } from "lucide-react";
import { saveFavorite } from "@/app/actions";

export function FavoriteForm({ id, saved }: { id: number; saved: boolean }) {
  const [error, action, pending] = useActionState(async (_previous: string | undefined, data: FormData) => saveFavorite(data), undefined);
  return <form action={action} className="favorite-control" aria-busy={pending}>
    <input name="product" type="hidden" value={id}/>
    <input name="remove" type="hidden" value={String(saved)}/>
    <button className="icon-button" disabled={pending} aria-pressed={saved}
      aria-label={saved ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}>
      <Heart size={18} fill={saved ? "currentColor" : "none"}/>
    </button>
    {error && <small className="field-error" role="alert">{error}</small>}
  </form>;
}
