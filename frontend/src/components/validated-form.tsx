"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Field } from "@/features/operations";
import { fieldRules, validateFields, type FormErrors, type FormFailure } from "@/lib/form-validation";

export function useFormValidation(fields: Field[], scope: string) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState<string>();
  const formId = useId();
  const rules = fields.map(field => fieldRules(field, scope));

  function inputErrors(form: HTMLFormElement, data: FormData) {
    const next = validateFields(rules, data);
    for (const field of rules) {
      const control = form.elements.namedItem(field.name);
      if (control instanceof HTMLInputElement && control.validity.badInput) next[field.name] = "مقدار معتبر وارد کنید.";
    }
    return next;
  }

  function validate(form: HTMLFormElement) {
    const data = new FormData(form);
    const next = inputErrors(form, data);
    setErrors(next);
    setMessage(undefined);
    const first = Object.keys(next)[0];
    if (first) {
      const control = form.elements.namedItem(first);
      if (control instanceof HTMLElement) control.focus();
      else if (control instanceof RadioNodeList) (control.item(0) as HTMLElement | null)?.focus();
      return null;
    }
    return data;
  }

  function change(event: FormEvent, owner?: HTMLFormElement) {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
    const form = owner ?? (event.currentTarget as HTMLFormElement);
    const updated = inputErrors(form, new FormData(form));
    setMessage(undefined);
    setErrors(previous => Object.fromEntries(Object.entries(previous).flatMap(([name, error]) => {
      if (name === control.name || rules.some(rule => rule.name === name && rule.match === control.name) ||
        (control.name === "price" && name === "discount_price") || (control.name === "min_price" && name === "max_price") ||
        (control.name === "seed_limit" && name === "min_viewed_products")) {
        return updated[name] ? [[name, updated[name]]] : [];
      }
      return [[name, error]];
    })));
  }

  function failure(result: FormFailure) {
    const fieldErrors = result.fields ?? {};
    const otherErrors = Object.entries(fieldErrors)
      .filter(([name]) => !rules.some(field => field.name === name && field.type !== "hidden"))
      .map(([, error]) => error);
    setMessage([result.message, ...otherErrors].filter(Boolean).join(" "));
    setErrors(fieldErrors);
  }

  return { rules, errors, message, validate, change, failure, formId };
}

export function ValidatedField({ field, error, formId, reveal = false }: {
  field: Field; error?: string; formId: string; reveal?: boolean;
}) {
  const id = formId + "-" + field.name;
  const value = String(field.value ?? "");
  if (field.type === "hidden") return <input type="hidden" name={field.name} value={value}/>;
  const accessibility = { "aria-invalid": error ? true as const : undefined, "aria-describedby": error ? id + "-error" : undefined };
  const common = { id, name: field.name, required: field.required, "aria-label": field.label, ...accessibility };
  const feedback = error && <small id={id + "-error"} className="field-error" role="alert">{error}</small>;
  if (field.type === "radio") return <fieldset><legend>{field.label}</legend>
    {field.options?.map(([option, label]) => <label key={option}>
      <input {...common} id={undefined} type="radio" value={option} defaultChecked={value === option}/>{label}
    </label>)}{feedback}
  </fieldset>;
  if (field.type === "checkbox") return <div><label className="checkbox-field">
    <input {...common} type="checkbox" defaultChecked={Boolean(field.value)}/>{field.label}
  </label>{feedback}</div>;

  return <label htmlFor={id}>{field.label}
    {field.type === "select" ? <select {...common} defaultValue={value}>
      {field.options?.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
    </select> : field.type === "textarea" ? <textarea {...common} defaultValue={value} rows={4} maxLength={field.maxLength}/> :
      <input {...common}
        type={(field.type === "decimal" || field.type === "float") || (field.type === "password" && reveal) ? "text" : field.type ?? "text"}
        inputMode={(field.type === "decimal" || field.type === "float") ? "decimal" : undefined}
        defaultValue={field.type === "file" ? undefined : value}
        autoComplete={field.autoComplete} minLength={field.minLength} maxLength={field.maxLength}
        min={field.min} max={field.max} step={field.type === "number" ? 1 : undefined}
        accept={field.type === "file" ? "image/jpeg,image/png,image/webp" : undefined}/>}
    {feedback}
  </label>;
}

export function ValidatedForm({ fields, scope, label, action, className, children }: {
  fields: Field[];
  scope: string;
  label: string;
  action: (data: FormData) => Promise<FormFailure | void>;
  className: string;
  children?: ReactNode;
}) {
  const form = useFormValidation(fields, scope);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = form.validate(event.currentTarget);
    if (!data) return;

    submitting.current = true;
    setPending(true);
    try {
      const failure = await action(data);
      if (failure) form.failure(failure);
    } catch {
      form.failure({ message: "ارسال فرم ممکن نشد. دوباره تلاش کنید." });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return <form action={action as (data: FormData) => Promise<void>} className={className} noValidate onSubmit={submit} onChange={form.change} aria-busy={pending}>
    {form.message && <p role="alert" className="field-error">{form.message}</p>}
    {form.rules.map(field => <ValidatedField key={field.name} field={field} error={form.errors[field.name]} formId={form.formId}/>)}
    {children}
    <button className="button" disabled={pending}>{pending ? "در حال ارسال…" : label}</button>
  </form>;
}
