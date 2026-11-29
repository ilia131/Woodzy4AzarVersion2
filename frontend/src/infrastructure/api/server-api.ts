export const apiBase = process.env.DJANGO_API_URL?.replace(/\/+$/, "");

export async function djangoRequest(path: string, init?: RequestInit): Promise<Response> {
  if (!apiBase) throw new Error("Django API is not configured.");
  return fetch(apiBase + "/" + path, { ...init, cache: init?.cache ?? "no-store", signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
}
