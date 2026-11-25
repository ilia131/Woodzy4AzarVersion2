import { baseApi, requestError } from "@/infrastructure/api/base-api";
import type { DashboardData } from "./contracts";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    dashboard: builder.query<DashboardData, { accountId: number; version: string }>({
      async queryFn({ accountId }, _api, _options, fetchPage) {
        const result = await fetchPage({ url: "dashboard", cache: "no-store" });
        if (result.error) return { error: result.error };
        const data = result.data as DashboardData;
        return data?.overview?.profile?.id === accountId
          ? { data } : { error: requestError(401) };
      },
      keepUnusedDataFor: 45,
      providesTags: ["Dashboard"],
    }),
  }),
});
