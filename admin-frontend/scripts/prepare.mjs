import { cp, mkdir, rm } from "node:fs/promises";

const source = new URL("../../frontend/src/", import.meta.url);
const target = new URL("../src/shared/", import.meta.url);
await mkdir(new URL("app/", target), { recursive: true });
for (const path of ["features/customer.tsx", "features/auth/api.ts", "infrastructure/api/base-api.ts", "infrastructure/api/credentials.ts"]) {
  await rm(new URL(path, target), { force: true });
}
for (const path of ["components", "state", "lib", "infrastructure", "shared", "features/auth", "features/cart", "features/dashboard", "features/search", "features/products", "features/categories", "features/favorites", "features/account", "features/addresses", "features/checkout", "features/operations.ts",
  "app/actions.ts", "app/session-actions.ts", "app/cart-actions.ts", "app/store-actions.ts",
  "app/account-actions.ts", "app/tokens.css", "app/globals.css"]) {
  await cp(new URL(path, source), new URL(path, target), { recursive: true });
}
