import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, browserJson } from "../src/infrastructure/api/browser-api";
import { createQueryClient } from "../src/infrastructure/query/client";
import { queryKeys } from "../src/infrastructure/query/keys";
import { decodeOverview, decodePreviews } from "../src/features/dashboard/api";
import { decodeSuggestions, suggestionOptions } from "../src/features/search/api";
import { readPage } from "../src/lib/pagination";
import { addressFields } from "../src/features/addresses/fields";
import { savedGuestLines } from "../src/features/cart/storage";

test("search DTO mapping encodes slugs and rejects malformed responses", () => {
  assert.deepEqual(decodeSuggestions({ products: [{ id: 2, title: "مبل", slug: "a/b" }], categories: [] }),
    [{ id: 2, label: "مبل", slug: "a/b", href: "/products/a%2Fb" }]);
  assert.throws(() => decodeSuggestions({ products: [null], categories: [] }), { status: "INVALID_RESPONSE" });
  assert.equal(suggestionOptions("م", true).enabled, false);
  assert.equal(suggestionOptions("مبل", false).enabled, false);
});

test("dashboard validates identity and malformed optional panels stay isolated", () => {
  const overview = { profile: { id: 4, first_name: "مینا", phone: "", email: "" },
    favorite_count: 1, reviews: { count: 0 }, notifications: { unread_count: 0 } };
  assert.deepEqual(decodeOverview({ overview }, 4), overview);
  assert.throws(() => decodeOverview({ overview }, 7), { status: 401 });
  assert.throws(() => decodeOverview({ overview: { profile: { id: 4 } } }, 4), { status: "INVALID_RESPONSE" });
  const previews = decodePreviews({ accountId: 4, orders: { count: 1, results: [{ id: 1 }] }, payments: { results: [null] } }, 4);
  assert.equal(previews.payments, null);
  assert.equal(previews.orders?.count, 1);
});

test("React Query deduplicates reads and removing an account cannot remove public cache", async () => {
  const client = createQueryClient();
  const key = queryKeys.dashboardSection(10, "v1", "overview");
  let calls = 0;
  try {
    const load = () => client.fetchQuery({ queryKey: key, queryFn: async () => ++calls });
    assert.deepEqual(await Promise.all([load(), load()]), [1, 1]);
    client.setQueryData(queryKeys.searchSuggestions("مبل"), []);
    client.removeQueries({ queryKey: queryKeys.account });
    assert.equal(client.getQueryData(key), undefined);
    assert.deepEqual(client.getQueryData(queryKeys.searchSuggestions("مبل")), []);
    assert.notDeepEqual(key, queryKeys.dashboardSection(11, "v1", "overview"));
    assert.notDeepEqual(key, queryKeys.dashboardSection(10, "v2", "overview"));
  } finally { client.clear(); }
});

test("browser API encodes parameters, maps HTTP errors and forwards cancellation", async ({ mock }) => {
  const signal = new AbortController();
  const fetchStub = mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    return new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
  });
  const pending = browserJson("/api/search", { q: "x&y" }, signal.signal, value => value);
  signal.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(fetchStub.mock.calls[0].arguments[0], "/api/search?q=x%26y");
  fetchStub.mock.restore();
  mock.method(globalThis, "fetch", async () => new Response("invalid", { status: 503 }));
  await assert.rejects(browserJson("/api/search", {}, new AbortController().signal, decodeSuggestions),
    (error: unknown) => error instanceof ApiError && error.status === 503);
});

test("pagination, address defaults and persisted guest cart are bounded", () => {
  assert.equal(readPage({ page: ["3", "4"] }), 3);
  assert.equal(readPage({ page: "999999" }), 100_000);
  assert.equal(readPage({ page: "invalid" }), 1);
  assert.equal(addressFields({ is_default: true }).find(field => field.name === "is_default")?.value, true);
  const line = { id: 1, title: "مبل", slug: "sofa", quantity: 1 };
  assert.deepEqual(savedGuestLines([line, { ...line, quantity: 2 }, { ...line, id: 2, quantity: 100 }]), [{ ...line, quantity: 2 }]);
});
