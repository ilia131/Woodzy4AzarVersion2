import { queryOptions, useQuery } from "@tanstack/react-query";
import { ApiError, browserJson, isRecord } from "@/infrastructure/api/browser-api";
import { queryKeys } from "@/infrastructure/query/keys";

function labels(rows: unknown, key: "title" | "name") {
  if (!Array.isArray(rows)) throw new ApiError("INVALID_RESPONSE");
  return rows.map((row: unknown) => {
    if (!isRecord(row) || typeof row.id !== "number" || typeof row.slug !== "string" ||
        typeof row[key] !== "string") throw new ApiError("INVALID_RESPONSE");
    return { id: row.id, slug: row.slug, label: row[key] };
  });
}

export function decodeSuggestions(value: unknown) {
  if (!isRecord(value)) throw new ApiError("INVALID_RESPONSE");
  return [
    ...labels(value.products, "title").map(row => ({ ...row, href: "/products/" + encodeURIComponent(row.slug) })),
    ...labels(value.categories, "name").map(row => ({ ...row, href: "/categories/" + encodeURIComponent(row.slug) })),
  ];
}

export function suggestionOptions(term: string, open: boolean) {
  return queryOptions({
    queryKey: queryKeys.searchSuggestions(term),
    queryFn: ({ signal }) => browserJson("/api/search", { q: term }, signal, decodeSuggestions),
    enabled: open && term.length >= 2 && term.length <= 120,
    gcTime: 30_000,
  });
}

export function useSuggestions(term: string, open: boolean) {
  return useQuery(suggestionOptions(term, open));
}
