"use client";

import Form from "next/form";
import { type ReactNode } from "react";
import type { Field } from "@/features/operations";
import { ValidatedField, useFormValidation } from "./validated-form";

export function SearchForm({ action, label, className, value, placeholder, maxLength = 120, required = false, icon, button = "جست‌وجو", name = "q", filters = [] }: {
  action: string;
  label: string;
  className: string;
  value?: string;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  icon?: ReactNode;
  button?: string;
  name?: string;
  filters?: Field[];
}) {
  const validation = useFormValidation([{ name, label, required, minLength: required ? 2 : undefined, maxLength }, ...filters], "search");
  const error = validation.errors[name];
  const errorId = validation.formId + "-error";
  return <Form action={action} className={className} role="search" noValidate
    onChange={validation.change} onSubmit={event => { if (!validation.validate(event.currentTarget)) event.preventDefault(); }}>
    <label className="field">{icon}<input name={name} aria-label={label} placeholder={placeholder} defaultValue={value}
      required={required} maxLength={maxLength} aria-invalid={!!error || undefined} aria-describedby={error ? errorId : undefined}/></label>
    {filters.map(field => <ValidatedField key={field.name} field={field} error={validation.errors[field.name]} formId={validation.formId}/>)}
    <button className="button">{button}</button>
    {error && <small className="field-error" id={errorId} role="alert">{error}</small>}
  </Form>;
}
