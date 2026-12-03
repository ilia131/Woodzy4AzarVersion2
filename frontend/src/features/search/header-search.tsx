"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import Form from "next/form";
import { useFormValidation } from "@/components/validated-form";
import { searchApi } from "@/features/search/api";

export function HeaderSearch() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const validation = useFormValidation([{ name: "q", label: "جست‌وجوی محصولات", required: true, minLength: 2, maxLength: 120 }], "search");
  const error = validation.errors.q;
  const errorId = validation.formId + "-error";
  useEffect(() => {
    const id = window.setTimeout(() => setTerm(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);
  const { currentData } = searchApi.useSuggestionsQuery(term, { skip: !open || term.length < 2 });
  const suggestions = currentData ? [
    ...currentData.products.map(row => ({ ...row, href: "/products/" + encodeURIComponent(row.slug) })),
    ...currentData.categories.map(row => ({ ...row, title: row.name, href: "/categories/" + encodeURIComponent(row.slug) })),
  ] : [];
  return <Form className="header-search" action="/search" role="search" noValidate onChange={validation.change}
    onSubmit={event => { if (!validation.validate(event.currentTarget)) event.preventDefault(); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
    <button className="search-icon" aria-label="اجرای جست‌وجو"><Search size={18}/></button>
    <input aria-label="جست‌وجوی محصولات" name="q" aria-invalid={!!error || undefined} aria-describedby={error ? errorId : undefined} minLength={2} maxLength={120} required placeholder="جست‌وجو در محصولات و دسته‌بندی‌ها" value={query}
      onFocus={() => setOpen(true)} onChange={event => { setOpen(true); setQuery(event.target.value); }} autoComplete="off"/>
    {error && <small id={errorId} className="field-error header-search-error" role="alert">{error}</small>}
    {open && query.trim() === term && suggestions.length > 0 && <ul className="suggestions" aria-label="پیشنهادهای جست‌وجو">
      {suggestions.map(row => <li key={row.href}><Link prefetch={false} href={row.href} onClick={() => setOpen(false)}>{row.title}</Link></li>)}
    </ul>}
  </Form>;
}
