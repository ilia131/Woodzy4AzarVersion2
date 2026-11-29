import { useMutation } from "@tanstack/react-query";
import { saveCartLine } from "@/app/cart-actions";
import { ApiError } from "@/infrastructure/api/browser-api";

export function useSaveCartLineMutation() {
  return useMutation({
    async mutationFn({ id, quantity, merge }: { id: number; quantity: number; merge?: boolean }) {
      const status = await saveCartLine(id, quantity, merge).catch(() => { throw new ApiError("NETWORK"); });
      if (status !== 200) throw new ApiError(status);
    },
  });
}
