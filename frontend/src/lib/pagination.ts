import type { Query } from "./types";

export function readPage(query: Query) {
  const raw = Array.isArray(query.page) ? query.page[0] : query.page;
  return Math.min(100_000, Math.max(1, parseInt(raw ?? "", 10) || 1));
}
