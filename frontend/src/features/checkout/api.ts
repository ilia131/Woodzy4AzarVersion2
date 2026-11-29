import { authorized, BackendError } from "@/lib/private-api";
import { isRecord } from "@/infrastructure/api/browser-api";

export function decodeCart(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.results) || !value.results.every(isRecord) || !isRecord(value.summary)) {
    throw new BackendError(502);
  }
  const { subtotal, available_item_count } = value.summary;
  if ((typeof subtotal !== "string" && typeof subtotal !== "number") || typeof available_item_count !== "number") {
    throw new BackendError(502);
  }
  return { results: value.results, next: Boolean(value.next), previous: Boolean(value.previous), summary: { subtotal, available_item_count } };
}

export async function getCart(page?: number) {
  return decodeCart(await authorized(page === undefined ? "cart/" : "cart/?page=" + page));
}

export async function getOrderForPayment(id: string) {
  const data: unknown = await authorized("orders/" + id + "/");
  if (!isRecord(data) || typeof data.order_number !== "string" ||
      (typeof data.total_amount !== "string" && typeof data.total_amount !== "number") ||
      typeof data.status !== "string") throw new BackendError(502);
  return data;
}

export async function getPaymentStatus(id: string) {
  const data: unknown = await authorized("payments/" + id + "/status/");
  if (!isRecord(data) || typeof data.provider !== "string" || typeof data.status !== "string") throw new BackendError(502);
  return data;
}
