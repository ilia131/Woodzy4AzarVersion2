"use client";

import Form from "next/form";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useFormValidation } from "@/components/validated-form";

const sorts = [["", "پیش‌فرض"], ["-newest", "تازه‌ترین"], ["price", "کمترین قیمت"], ["-price", "بیشترین قیمت"], ["-score", "محبوب‌ترین"]] as [string, string][];

export function CatalogFilters({ path, phrase, clearPath, summary, currency, filters, groups, children }: {
  path: string;
  phrase?: string;
  clearPath: string;
  summary: ReactNode;
  currency: string;
  filters: { ordering: string; category: string; minPrice: string; maxPrice: string; inStock: boolean };
  groups?: { slug: string; name: string }[];
  children: ReactNode;
}) {
  const categoryOptions: [string, string][] = [["", "همه دسته‌ها"], ...((groups ?? []).map(group => [group.slug, group.name] as [string, string]))];
  const validation = useFormValidation([
    { name: "ordering", label: "مرتب‌سازی", type: "select", options: sorts },
    { name: "category", label: "دسته‌بندی", type: "select", options: categoryOptions },
    { name: "min_price", label: "حداقل قیمت" },
    { name: "max_price", label: "حداکثر قیمت" },
    { name: "in_stock", label: "فقط کالاهای موجود", type: "checkbox" },
  ], "catalog");

  function price(name: "min_price" | "max_price", label: string, value: string) {
    const error = validation.errors[name];
    const errorId = validation.formId + "-" + name;
    return <label>{label} ({currency})<input form="catalog-filter" name={name} type="number" step="0.01" min="0"
      defaultValue={value} placeholder="بدون محدودیت" aria-label={label + " (" + currency + ")"}
      aria-invalid={!!error || undefined} aria-describedby={error ? errorId : undefined}/>
      {error && <small className="field-error" id={errorId} role="alert">{error}</small>}
    </label>;
  }

  return <div className="catalog-filters" onChange={event => {
    const form = event.target instanceof HTMLElement && "form" in event.target ? event.target.form : null;
    if (form instanceof HTMLFormElement) validation.change(event, form);
  }}>
    <Form action={path} id="catalog-filter" noValidate onSubmit={event => {
      if (!validation.validate(event.currentTarget)) event.preventDefault();
    }}>
      {phrase !== undefined && <input name="q" type="hidden" value={phrase}/>}
    </Form>
    <div className="catalog-toolbar"><span>{summary}</span>
      <label>مرتب‌سازی <select form="catalog-filter" name="ordering" defaultValue={filters.ordering}>
        {sorts.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select></label>
    </div>
    <div className="catalog-layout">
      <aside className="filter-panel">
        <h2><SlidersHorizontal size={18}/> فیلتر محصولات</h2>
        {groups && <label>دسته‌بندی<select form="catalog-filter" name="category" defaultValue={filters.category}>
          {categoryOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>}
        {price("min_price", "حداقل قیمت", filters.minPrice)}
        {price("max_price", "حداکثر قیمت", filters.maxPrice)}
        <label className="stock"><input form="catalog-filter" name="in_stock" type="checkbox" value="true" defaultChecked={filters.inStock}/> فقط کالاهای موجود</label>
        <button type="submit" form="catalog-filter" className="button">اعمال فیلتر و مرتب‌سازی</button>
        <Link href={clearPath} className="inline-link">پاک‌کردن فیلترها</Link>
      </aside>
      {children}
    </div>
  </div>;
}
