import type { Field } from "@/features/operations";
import type { Row } from "@/lib/private-api";

const fields: Field[] = [
  { name: "label", label: "عنوان آدرس" }, { name: "recipient_name", label: "گیرنده", required: true },
  { name: "recipient_phone", label: "شماره گیرنده", type: "tel", required: true }, { name: "province", label: "استان", required: true },
  { name: "city", label: "شهر", required: true }, { name: "postal_code", label: "کد پستی", required: true },
  { name: "address_line", label: "نشانی", type: "textarea", required: true }, { name: "is_default", label: "آدرس پیش‌فرض", type: "checkbox" },
];

export function addressFields(row: Row = {}): Field[] {
  return fields.map(field => {
    const value = row[field.name];
    return { ...field, value: typeof value === "string" || typeof value === "boolean" ? value : undefined };
  });
}
