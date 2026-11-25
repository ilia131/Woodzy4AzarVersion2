import { baseApi } from "@/infrastructure/api/base-api";

const cartApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    saveCartLine: builder.mutation<null, { id: number; quantity: number; merge?: boolean }>({
      query: args => ({ operation: "cart", ...args }),
    }),
  }),
});
export const { useSaveCartLineMutation } = cartApi;
