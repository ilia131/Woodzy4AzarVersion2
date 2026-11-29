export const apiBase = process.env.DJANGO_API_URL?.replace(/\/+$/, "");

export async function djangoRequest(path: string, init?: RequestInit): Promise<Response> {
  if (!apiBase) throw new Error("Django API is not configured.");
  return djangoFetch(apiBase + "/" + path, init);
}

export function djangoFetch(url: string | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (process.env.DJANGO_API_FORWARDED_PROTO === "https") headers.set("X-Forwarded-Proto", "https");
  return fetch(url, { ...init, headers, cache: init?.cache ?? "no-store", signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
}
