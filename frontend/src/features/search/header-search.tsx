"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import Form from "next/form";
import { useSuggestions } from "@/features/search/api";

export function HeaderSearch() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setTerm(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);
  const { data: suggestions = [] } = useSuggestions(term, open);
  return <Form className="header-search" action="/search" role="search"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
    <button className="search-icon" aria-label="اجرای جست‌وجو"><Search size={18}/></button>
    <input aria-label="جست‌وجوی محصولات" name="q" minLength={2} maxLength={120} required placeholder="جست‌وجو در محصولات و دسته‌بندی‌ها" value={query}
      onFocus={() => setOpen(true)} onChange={event => { setOpen(true); setQuery(event.target.value); }} autoComplete="off"/>
    {open && query.trim() === term && suggestions.length > 0 && <ul className="suggestions" aria-label="پیشنهادهای جست‌وجو">
      {suggestions.map(row => <li key={row.href}><Link prefetch={false} href={row.href} onClick={() => setOpen(false)}>{row.label}</Link></li>)}
    </ul>}
  </Form>;
}
