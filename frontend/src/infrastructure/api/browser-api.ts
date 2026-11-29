type ApiStatus = number | "NETWORK" | "TIMEOUT" | "INVALID_RESPONSE";

const messages: Partial<Record<ApiStatus, string>> = {
  400: "اطلاعات واردشده را بررسی کنید.",
  401: "نشست معتبر نیست. دوباره وارد شوید.",
  403: "مجوز انجام این عملیات را ندارید.",
  404: "اطلاعات درخواستی پیدا نشد.",
  409: "عملیات با وضعیت فعلی سازگار نیست. موجودی را بررسی کنید.",
  429: "تعداد درخواست‌ها بیش از حد مجاز است.",
  NETWORK: "ارتباط با فروشگاه برقرار نشد.",
  TIMEOUT: "پاسخی از فروشگاه دریافت نشد. دوباره تلاش کنید.",
  INVALID_RESPONSE: "پاسخ فروشگاه قابل پردازش نبود.",
};

export class ApiError extends Error {
  constructor(readonly status: ApiStatus) {
    super(messages[status] ?? (typeof status === "number" && status >= 500
      ? "سرویس فروشگاه موقتاً در دسترس نیست."
      : "ارتباط با فروشگاه برقرار نشد."));
    this.name = "ApiError";
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function browserJson<T>(
  path: "/api/dashboard" | "/api/search",
  params: Record<string, string>,
  signal: AbortSignal,
  decode: (value: unknown) => T,
): Promise<T> {
  const timeout = AbortSignal.timeout(10_000);
  const combined = AbortSignal.any([signal, timeout]);
  try {
    const response = await fetch(path + "?" + new URLSearchParams(params), {
      credentials: "same-origin", cache: "no-store", signal: combined, headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new ApiError(response.status);

    let data: unknown;
    try { data = await response.json(); }
    catch (error) {
      if (combined.aborted) throw error;
      throw new ApiError("INVALID_RESPONSE");
    }

    return decode(data);
  } catch (error) {
    if (signal.aborted || error instanceof ApiError) throw error;
    throw new ApiError(timeout.aborted ? "TIMEOUT" : "NETWORK");
  }
}
