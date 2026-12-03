import { favoriteIds } from "@/lib/catalog";
import { FavoriteForm } from "./form";

export async function FavoriteButton({ id, remove }: { id: number; remove?: boolean }) {
  return <FavoriteForm id={id} saved={remove ?? (await favoriteIds([id])).has(id)}/>;
}
