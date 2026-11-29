import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { ApiError, browserJson, isRecord } from "@/infrastructure/api/browser-api";
import { queryKeys } from "@/infrastructure/query/keys";
import type { DashboardOverview, Page } from "./contracts";

export function decodeOverview(value: unknown, accountId: number): DashboardOverview {
  if (!isRecord(value) || !isRecord(value.overview)) throw new ApiError("INVALID_RESPONSE");
  const { profile, favorite_count, reviews, notifications } = value.overview;
  if (!isRecord(profile) || typeof profile.id !== "number") throw new ApiError("INVALID_RESPONSE");
  if (profile.id !== accountId) throw new ApiError(401);
  if (typeof profile.first_name !== "string" || typeof profile.phone !== "string" ||
      typeof profile.email !== "string" || typeof favorite_count !== "number" ||
      !isRecord(reviews) || typeof reviews.count !== "number" ||
      !isRecord(notifications) || typeof notifications.unread_count !== "number") {
    throw new ApiError("INVALID_RESPONSE");
  }
  return {
    profile: { id: profile.id, first_name: profile.first_name, phone: profile.phone, email: profile.email },
    favorite_count,
    reviews: { count: reviews.count },
    notifications: { unread_count: notifications.unread_count },
  };
}

function previewPage(value: unknown): Page<Record<string, unknown>> | null {
  if (!isRecord(value) || typeof value.count !== "number" ||
      !Array.isArray(value.results) || !value.results.every(isRecord)) return null;
  return { count: value.count, results: value.results };
}

export function decodePreviews(value: unknown, accountId: number) {
  if (!isRecord(value) || typeof value.accountId !== "number") throw new ApiError("INVALID_RESPONSE");
  if (value.accountId !== accountId) throw new ApiError(401);
  return {
    orders: previewPage(value.orders),
    payments: previewPage(value.payments),
    addresses: previewPage(value.addresses),
    notifications: previewPage(value.notifications),
    searches: previewPage(value.searches),
    favorites: previewPage(value.favorites),
    views: previewPage(value.views),
  };
}

function dashboardOptions<T>(accountId: number | undefined, revision: string, section: "overview" | "previews", decode: (value: unknown, accountId: number) => T) {
  return queryOptions({
    queryKey: queryKeys.dashboardSection(accountId, revision, section),
    queryFn: accountId === undefined ? skipToken :
      ({ signal }) => browserJson("/api/dashboard", { section }, signal, value => decode(value, accountId)),
    staleTime: 45_000,
  });
}

export function useDashboard(accountId: number | undefined, revision: string) {
  return {
    overview: useQuery(dashboardOptions(accountId, revision, "overview", decodeOverview)),
    previews: useQuery(dashboardOptions(accountId, revision, "previews", decodePreviews)),
  };
}
