"use server";

import { revalidatePath } from "next/cache";
import { authorized, BackendError } from "@/lib/private-api";

export async function saveCartLine(id: number, quantity: number, merge = false) {
  if (!Number.isSafeInteger(id) || id < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return 400;
  try {
    await authorized(merge ? "cart/merge-item/" : "cart/items/", "POST", { product_id: id, quantity });
    revalidatePath("/checkout/cart");
    revalidatePath("/checkout/details");
    return 200;
  } catch (error) {
    return error instanceof BackendError ? error.status : 503;
  }
}
