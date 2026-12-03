import type { Field } from "@/features/operations";

export type FormErrors = Record<string, string>;
export type FormFailure = { message?: string; fields?: FormErrors };

const decimal = /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/;
function moneyUnits(value: string) {
  const [whole, fractional = ""] = value.split(".");
  return BigInt(whole || "0") * BigInt(100) + BigInt(fractional.padEnd(2, "0"));
}

const imageTypes: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

function digits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
}

export function validPhone(value: string) {
  let phone = digits(value).replace(/[\s()-]/g, "");
  if (/^09\d{9}$/.test(phone)) phone = "+98" + phone.slice(1);
  if (phone.startsWith("00")) phone = "+" + phone.slice(2);
  return phone.startsWith("+98") ? /^\+989\d{9}$/.test(phone) : /^\+[1-9]\d{7,14}$/.test(phone);
}

export function fieldError(field: Field, data: FormData): string | undefined {
  const raw = data.get(field.name);
  const value = typeof raw === "string" ? (field.type === "password" ? raw : raw.trim()) : "";
  if (field.type === "file") {
    if (!(raw instanceof File) || !raw.size) return field.required ? "یک فایل انتخاب کنید." : undefined;
    const mime = imageTypes[raw.name.split(".").pop()?.toLowerCase() ?? ""];
    if (!mime || (raw.type && raw.type !== mime)) return "تصویر باید JPEG، PNG یا WebP باشد.";
    if (raw.size > 5 * 1024 * 1024) return "حجم تصویر نباید بیشتر از ۵ مگابایت باشد.";
    return;
  }
  if (field.required && !value) return "این فیلد الزامی است.";
  if (!value) return;

  const length = Array.from(value).length;
  if (field.maxLength !== undefined && length > field.maxLength) return `حداکثر ${field.maxLength} نویسه وارد کنید.`;
  if (field.minLength !== undefined && length < field.minLength) return `حداقل ${field.minLength} نویسه وارد کنید.`;
  if (field.type === "email" && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)) return "ایمیل معتبر وارد کنید.";
  if (field.type === "tel" && !validPhone(value)) return "شماره موبایل ایران یا شماره بین‌المللی معتبر وارد کنید.";
  if (field.type === "url") {
    try {
      const url = new URL(value);
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || value.includes("#")) {
        return "نشانی کامل HTTP یا HTTPS بدون نام کاربری، گذرواژه یا بخش پایانی (#) وارد کنید.";
      }
    } catch { return "نشانی اینترنتی معتبر وارد کنید."; }
  }
  if (field.name === "postal_code" && !/^\d{10}$/.test(digits(value).replace(/[\s-]/g, ""))) return "کد پستی ۱۰ رقمی وارد کنید.";
  if (field.name === "slug" && !/^[\p{L}\p{N}_-]+$/u.test(value)) return "از حروف، اعداد، خط تیره یا زیرخط استفاده کنید.";
  if (field.name === "password" && field.minLength === 8 && /^\p{Nd}+$/u.test(value)) return "گذرواژه نمی‌تواند فقط عدد باشد.";
  if (field.match && raw !== data.get(field.match)) return "تکرار گذرواژه یکسان نیست.";
  if (field.type === "select" || field.type === "radio") {
    if (!field.options?.some(([option]) => option === value)) return "یکی از گزینه‌های موجود را انتخاب کنید.";
  }
  if (field.type === "checkbox" && !["on", "true"].includes(value)) return "وضعیت این گزینه معتبر نیست.";
  if (field.type === "number" || field.type === "decimal" || field.type === "float") {
    const number = Number(value);
    if (!(field.type === "decimal" ? decimal.test(value) && value.split(".")[0].replace(/^0+/, "").length <= 14 : field.type === "float" ? /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(number) : /^-?\d+$/.test(value) && Number.isSafeInteger(number))) return field.type === "decimal" ? "مبلغ معتبر با حداکثر ۱۴ رقم صحیح و دو رقم اعشار وارد کنید." : field.type === "float" ? "عدد معتبر وارد کنید." : "عدد صحیح وارد کنید.";
    if (field.min !== undefined && number < field.min) return `مقدار باید حداقل ${field.min} باشد.`;
    if (field.max !== undefined && number > field.max) return `مقدار نباید بیشتر از ${field.max} باشد.`;
    if (field.name === "min_viewed_products" && data.get("seed_limit") && number > Number(data.get("seed_limit"))) return "این مقدار نباید از حد پیشنهاد اولیه بیشتر باشد.";
    if (field.name === "delta" && number === 0) return "تغییر موجودی باید غیرصفر باشد.";
    const price = data.get(field.name === "discount_price" ? "price" : "min_price");
    if (field.type === "decimal" && typeof price === "string" && decimal.test(price.trim())) {
      if (field.name === "discount_price" && moneyUnits(value) >= moneyUnits(price.trim())) return "قیمت تخفیف باید کمتر از قیمت اصلی باشد.";
      if (field.name === "max_price" && moneyUnits(value) < moneyUnits(price.trim())) return "حداکثر قیمت باید برابر یا بیشتر از حداقل قیمت باشد.";
    }
  }
}

export function validateFields(fields: Field[], data: FormData): FormErrors {
  return Object.fromEntries(fields.flatMap(field => {
    const error = fieldError(field, data);
    return error ? [[field.name, error]] : [];
  }));
}

const limits: Record<string, number> = {
  first_name: 150, last_name: 150, email: 254, phone: 32, recipient_phone: 32, postal_code: 24,
  recipient_name: 150, province: 100, city: 100, address_line: 500, label: 60, sku: 64,
  short_description: 500, comment: 4000, message: 3000, meta_title: 200, meta_description: 500,
  meta_keywords: 400, focus_keyword: 200, secondary_keywords: 400, canonical_url: 200,
  og_title: 200, og_description: 500, alt_text: 220, main_image_alt_text: 220, token: 1024,
};

export function fieldRules(field: Field, scope: string): Field {
  const review = ["addReview", "editReview"].includes(scope);
  const category = ["addCategory", "editCategory"].includes(scope);
  const maxLength = field.maxLength ?? limits[field.name] ?? ({
    name: scope === "contact" ? 120 : 160,
    title: review ? 160 : 200,
    slug: category ? 180 : 220,
    password: 128, old_password: 128, confirmation: 128,
  } as Record<string, number>)[field.name];
  if (["price", "discount_price", "min_price", "max_price"].includes(field.name)) {
    return { ...field, type: "decimal", min: field.name === "price" ? 0.01 : 0, max: 99999999999999.99 };
  }
  if (scope === "recommendation") {
    const count = ["history_days", "min_viewed_products", "seed_limit"].includes(field.name);
    const float = ["title_weight", "description_weight"].includes(field.name);
    return { ...field, type: float ? "float" : "number", min: count ? 1 : 0, max: field.name === "history_days" ? 365 : 100 };
  }
  if (field.name === "canonical_url") return { ...field, type: "url", maxLength };
  if (field.type === "number") return { ...field, max: field.max ?? 2147483647 };
  const newPassword = field.name === "password" && ["register", "reset", "password"].includes(scope);
  return { ...field, maxLength, minLength: newPassword ? 8 : field.minLength };
}

export function apiFormFailure(status: number, body?: unknown): FormFailure {
  const messages: Record<number, string> = {
    400: "اطلاعات واردشده را بررسی کنید.", 401: "نشست پایان یافته است. دوباره وارد شوید.", 403: "اجازه انجام این عملیات را ندارید.",
    404: "مورد درخواستی پیدا نشد.", 409: "وضعیت اطلاعات تغییر کرده است. دوباره بررسی کنید.",
    413: "حجم فایل ارسالی بیش از حد مجاز است.", 429: "تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید.",
  };
  const fields: FormErrors = {};
  if ([400, 409, 422].includes(status) && body && typeof body === "object" && !Array.isArray(body)) {
    for (const [name, errors] of Object.entries(body)) {
      const values = Array.isArray(errors) ? errors : [errors];
      const feedback = values.filter((item): item is string => typeof item === "string").join(" ").slice(0, 600);
      if (!feedback) continue;
      fields[name] = /phone is already registered/i.test(feedback) ? "این شماره موبایل قبلاً ثبت شده است." :
        /already exists|must be unique/i.test(feedback) ? "این مقدار قبلاً ثبت شده است." :
        /this field is required|may not be blank/i.test(feedback) ? "این فیلد الزامی است." : feedback;
    }
  }
  return { message: messages[status] ?? "سرویس موقتاً در دسترس نیست.", fields };
}
