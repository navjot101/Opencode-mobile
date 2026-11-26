"use client";

import { useState, type ReactNode } from "react";
import { SERVICE_LABELS, type ServiceType } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  BUDGET_RANGES,
  PLOT_SIZES,
  formatDateShort,
  formatSlot,
  isValidEmail,
  isValidPhone,
} from "./booking-utils";
import { ArrowLeft, ArrowRight, ChevronDown, Spinner } from "./icons";

export interface DetailsValues {
  name: string;
  phone: string;
  email: string;
  plotSize?: string;
  budget?: string;
  location?: string;
  notes?: string;
}

interface Values {
  name: string;
  phone: string;
  email: string;
  plotSize: string;
  budget: string;
  location: string;
  notes: string;
}

const EMPTY: Values = {
  name: "",
  phone: "",
  email: "",
  plotSize: "",
  budget: "",
  location: "",
  notes: "",
};

type Errors = Partial<Record<"name" | "phone" | "email", string>>;

function validate(v: Values): Errors {
  const errors: Errors = {};
  if (v.name.trim().length < 2) errors.name = "Please tell us your name.";
  if (!isValidPhone(v.phone))
    errors.phone = "Enter a valid phone (10–15 digits).";
  if (!isValidEmail(v.email.trim()))
    errors.email = "Enter a valid email address.";
  return errors;
}

const inputCls =
  "bk-input mt-2 w-full border-b border-ink/20 bg-transparent py-3 text-base text-ink outline-none transition-colors placeholder:text-ink-mute/50 focus:border-terra bp-surface disabled:opacity-50";

export default function DetailsStep({
  service,
  date,
  slot,
  submitting,
  error,
  onBack,
  onSubmit,
}: {
  service: ServiceType;
  date: string;
  slot: string;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: (v: DetailsValues) => void;
}) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);

  const errors = validate(values);
  const set = (k: keyof Values) => (v: string) =>
    setValues((prev) => ({ ...prev, [k]: v }));
  const blur = (k: keyof Values) => () =>
    setTouched((prev) => ({ ...prev, [k]: true }));
  const showError = (k: keyof Errors) =>
    (touched[k] || tried) && errors[k] ? errors[k] : undefined;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length > 0 || submitting) return;
    onSubmit({
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      plotSize: values.plotSize || undefined,
      budget: values.budget || undefined,
      location: values.location.trim() || undefined,
      notes: values.notes.trim() || undefined,
    });
  }

  return (
    <div>
      {/* Blueprint-mode niceties for native form chrome (placeholders,
          select dropdowns, focus ring) — scoped to .bk-input only. */}
      <style>{`
        html.blueprint .bk-input::placeholder { color: rgba(157,184,221,0.55); }
        html.blueprint .bk-input:focus { border-color: #7fa8e0 !important; }
        html.blueprint .bk-input { color-scheme: dark; }
        html.blueprint .bk-input option { background: #0e2a52; color: #dbe7f7; }
      `}</style>

      <p className="eyebrow">Step 03 — Tell us about the project</p>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border border-ink/15 bg-ivory-soft px-4 py-3 text-sm bp-surface">
        <span className="font-display text-base text-ink bp-ink">
          {SERVICE_LABELS[service]}
        </span>
        <span className="text-ink-mute bp-mute">·</span>
        <span className="text-ink-mute bp-mute">
          {formatDateShort(date)} · {formatSlot(slot)}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="ml-auto text-[11px] uppercase tracking-widest2 text-terra bp-accent underline-offset-4 hover:underline"
        >
          Edit
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-7">
        <Field
          id="bk-name"
          label="Full name"
          required
          error={showError("name")}
        >
          <input
            id="bk-name"
            type="text"
            autoComplete="name"
            maxLength={100}
            placeholder="e.g. Harpreet Gill"
            className={inputCls}
            value={values.name}
            onChange={(e) => set("name")(e.target.value)}
            onBlur={blur("name")}
            aria-invalid={Boolean(showError("name"))}
            aria-describedby={showError("name") ? "bk-name-error" : undefined}
            disabled={submitting}
          />
        </Field>

        <div className="grid gap-7 sm:grid-cols-2">
          <Field id="bk-phone" label="Phone" required error={showError("phone")}>
            <input
              id="bk-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder="+91 98xxx xxxxx"
              className={inputCls}
              value={values.phone}
              onChange={(e) => set("phone")(e.target.value)}
              onBlur={blur("phone")}
              aria-invalid={Boolean(showError("phone"))}
              aria-describedby={
                showError("phone") ? "bk-phone-error" : undefined
              }
              disabled={submitting}
            />
          </Field>
          <Field id="bk-email" label="Email" required error={showError("email")}>
            <input
              id="bk-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={120}
              placeholder="you@example.com"
              className={inputCls}
              value={values.email}
              onChange={(e) => set("email")(e.target.value)}
              onBlur={blur("email")}
              aria-invalid={Boolean(showError("email"))}
              aria-describedby={
                showError("email") ? "bk-email-error" : undefined
              }
              disabled={submitting}
            />
          </Field>
        </div>

        <div className="grid gap-7 sm:grid-cols-2">
          <Field id="bk-plot" label="Plot size">
            <Select
              id="bk-plot"
              value={values.plotSize}
              onChange={set("plotSize")}
              disabled={submitting}
              placeholder="Select…"
              options={PLOT_SIZES}
            />
          </Field>
          <Field id="bk-budget" label="Budget range">
            <Select
              id="bk-budget"
              value={values.budget}
              onChange={set("budget")}
              disabled={submitting}
              placeholder="Select…"
              options={BUDGET_RANGES}
            />
          </Field>
        </div>

        <Field id="bk-location" label="Project location">
          <input
            id="bk-location"
            type="text"
            autoComplete="address-level2"
            maxLength={200}
            placeholder="Kharar / Mohali / Chandigarh…"
            className={inputCls}
            value={values.location}
            onChange={(e) => set("location")(e.target.value)}
            disabled={submitting}
          />
        </Field>

        <Field id="bk-notes" label="Anything we should know?">
          <textarea
            id="bk-notes"
            rows={4}
            maxLength={1000}
            placeholder="Plot facing, family size, rooms you dream about, a reference you loved…"
            className={cn(inputCls, "resize-y leading-relaxed")}
            value={values.notes}
            onChange={(e) => set("notes")(e.target.value)}
            disabled={submitting}
          />
        </Field>

        {error && (
          <div
            role="alert"
            className="border border-terra/50 bg-terra/5 px-4 py-3 text-sm text-terra-deep bp-accent"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            className="btn-outline"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeft /> Back
          </button>
          <button
            type="submit"
            className="btn-primary disabled:pointer-events-none disabled:opacity-60"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Spinner /> Sending…
              </>
            ) : (
              <>
                Request booking <ArrowRight />
              </>
            )}
          </button>
        </div>
        <p className="text-xs text-ink-mute bp-mute">
          No payment now — we settle the consultation fee at the studio. Your
          details stay between you and Navpreet.
        </p>
      </form>
    </div>
  );
}

// ─── Editorial field wrapper ──────────────────────────────────────────────────

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute"
      >
        <span>
          {label}
          {required && <span className="text-terra bp-accent"> *</span>}
        </span>
        {error && (
          <span
            id={`${id}-error`}
            className="normal-case tracking-normal text-terra bp-accent"
          >
            {error}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

function Select({
  id,
  value,
  onChange,
  disabled,
  placeholder,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder: string;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={cn(inputCls, "appearance-none pr-8", !value && "text-ink-mute/70")}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1 top-[calc(50%+4px)] h-4 w-4 -translate-y-1/2 text-ink-mute bp-mute" />
    </div>
  );
}
