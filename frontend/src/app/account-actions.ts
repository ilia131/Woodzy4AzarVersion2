"use server";

import { cookies } from "next/headers";
import { markDashboardChanged } from "@/lib/dashboard-revision";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorized, BackendError } from "@/lib/private-api";
import { backendFieldErrors, type FormResult } from "@/features/form-validation";
import { operations, type OperationKey } from "@/features/operations";

const routes = /^\/(?:account\/(?:auth|recovery|dashboard|profile|orders|activity)|checkout\/(?:cart|details|payment|result)|admin\/(?:overview|products|editor|categories|inventory|orders|customers|payments|settings))(?:\?[^#]*)?$/;
export async function mutate(op: OperationKey, id: string, returnTo: string, form: FormData): Promise<void> {
  await submitMutation(op, id, returnTo, form, false);
}

export async function mutateCustomer(op: OperationKey, id: string, returnTo: string, form: FormData): Promise<FormResult> {
  return submitMutation(op, id, returnTo, form, true);
}

async function submitMutation(op: OperationKey, id: string, returnTo: string, form: FormData, inline: boolean): Promise<FormResult> {
  if (!Object.hasOwn(operations, op) || !routes.test(returnTo) || (id && !/^\d{1,16}$/.test(id))) redirect("/");
  if (process.env.WOODZY_TEST_PAYMENTS !== "1" &&
    (op === "simulate" || (op === "payment" && form.get("provider") === "mock"))) {
    redirect("/checkout/payment?feedback=unavailable");
  }
  const operation: (typeof operations)[OperationKey] = operations[op];
  const integers = "integers" in operation ? operation.integers : [];
  const booleans = "booleans" in operation ? operation.booleans : [];
  const multipart = "multipart" in operation && operation.multipart;
  const json: Record<string, unknown> = {};
  const fileForm = new FormData();
  let outcome = "saved";
  let destination: string | undefined;
  try {
    for (const field of operation.fields) {
      const raw = form.get(field);
      if (raw instanceof File) {
        if (raw.size > 5 * 1024 * 1024) throw new BackendError(400);
        if (multipart && raw.size > 0) fileForm.set(field, raw);
      } else if (booleans.includes(field)) {
        json[field] = raw === "true" || raw === "on";
        if (multipart) fileForm.set(field, String(json[field]));
      } else if (raw !== null) {
        json[field] = integers.includes(field) && raw !== "" ? Number(raw) : raw;
        if (multipart) fileForm.set(field, raw);
      }
    }
    const attributionToken = op === "order"
      ? (await cookies()).get("woodzy_torob_attribution")?.value
      : undefined;
    const extraHeaders = attributionToken
      ? { "X-Woodzy-Torob-Attribution": attributionToken }
      : undefined;
    const result = await authorized(
      operation.path(id),
      operation.method,
      operation.method === "DELETE" ? undefined : multipart ? fileForm : json,
      undefined,
      extraHeaders,
    );
    if (["profile", "addAddress", "editAddress", "removeAddress", "order", "cancelOrder", "payment", "simulate", "addReview", "editReview", "removeReview"].includes(op)) await markDashboardChanged();
    if ("result" in operation) destination = operation.result(result);
  } catch (error) {
    outcome = error instanceof BackendError ? String(error.status) : "unavailable";
    if (inline && outcome !== "401") {
      if (error instanceof BackendError && outcome === "400") return backendFieldErrors(error.details, operation.fields);
      return { error: outcome === "409" ? "وضعیت یا موجودی تغییر کرده است. سبد را بررسی کنید." :
        outcome === "429" ? "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید." :
        outcome === "404" && op === "order" ? "آدرس انتخاب‌شده در دسترس نیست." :
        "درخواست انجام نشد. دوباره تلاش کنید." };
    }
  }
  if (outcome === "401") redirect("/login?next=" + encodeURIComponent(returnTo));
  if (destination) redirect(destination);
  const path = new URL(returnTo, "https://woodzy.invalid");
  path.searchParams.set("feedback", outcome);
  revalidatePath(path.pathname);
  redirect(path.pathname + path.search);
}
