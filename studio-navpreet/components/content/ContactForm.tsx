"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FormEvent, useState } from "react";
import { cn } from "@/lib/utils";

type Status = "idle" | "sending" | "success" | "error";
type Errors = Partial<Record<"name" | "email" | "message", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "w-full border-b border-ink/25 bg-transparent py-3 text-base outline-none transition-colors duration-300 placeholder:text-ink-mute/60 focus:border-terra bp-surface";

function validate(fields: {
  name: string;
  email: string;
  message: string;
}): Errors {
  const errors: Errors = {};
  if (fields.name.trim().length < 2)
    errors.name = "Please tell us your name.";
  if (!EMAIL_RE.test(fields.email.trim()))
    errors.email = "That email doesn't look right.";
  if (fields.message.trim().length < 10)
    errors.message = "A line or two about your site helps us reply well.";
  return errors;
}

export default function ContactForm() {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [fields, setFields] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    website: "", // honeypot — humans never see or fill this
  });

  const set =
    (key: keyof typeof fields) =>
    (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      setFields((f) => ({ ...f, [key]: e.target.value }));
      if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }));
    };

  const blur = (key: keyof Errors) => () => {
    const next = validate(fields);
    setErrors((prev) => ({ ...prev, [key]: next[key] }));
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = validate(fields);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus("sending");
    setServerError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Something went wrong.");
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setServerError(
        err instanceof Error
          ? err.message
          : "Couldn't send your message. Please try WhatsApp instead."
      );
    }
  }

  function reset() {
    setFields({ name: "", email: "", phone: "", message: "", website: "" });
    setErrors({});
    setServerError(null);
    setStatus("idle");
  }

  return (
    <div className="relative border border-ink/15 p-6 [html.blueprint_&]:border-blueprint-line/50 md:p-10">
      <AnimatePresence mode="wait">
        {status === "success" ? (
          <motion.div
            key="success"
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-[420px] flex-col items-center justify-center text-center"
            role="status"
          >
            {/* stroke-drawn checkmark */}
            <svg
              viewBox="0 0 64 64"
              fill="none"
              className="h-20 w-20"
              aria-hidden
            >
              <motion.circle
                cx="32"
                cy="32"
                r="29"
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-terra"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: "easeInOut" }}
              />
              <motion.path
                d="M20 33.5 28.5 42 45 24"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-terra"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.55, ease: "easeOut" }}
              />
            </svg>
            <h3 className="mt-6 font-display text-3xl font-light">
              Message received.
            </h3>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-mute bp-mute">
              Thank you — Navpreet reads every message herself and usually
              replies within one working day.
            </p>
            <button
              onClick={reset}
              data-cursor="Again"
              className="btn-outline mt-8"
            >
              Send another
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={onSubmit}
            initial={false}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="space-y-7"
          >
            <p className="eyebrow bp-accent">Write to the studio</p>

            {/* honeypot */}
            <div className="hidden" aria-hidden>
              <label htmlFor="cf-website">Website</label>
              <input
                id="cf-website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={fields.website}
                onChange={set("website")}
              />
            </div>

            <Field
              id="cf-name"
              label="Your name"
              error={errors.name}
            >
              <input
                id="cf-name"
                type="text"
                autoComplete="name"
                placeholder="Harpreet Gill"
                className={cn(inputClass, errors.name && "border-terra")}
                value={fields.name}
                onChange={set("name")}
                onBlur={blur("name")}
                aria-invalid={!!errors.name}
                required
              />
            </Field>

            <Field id="cf-email" label="Email" error={errors.email}>
              <input
                id="cf-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={cn(inputClass, errors.email && "border-terra")}
                value={fields.email}
                onChange={set("email")}
                onBlur={blur("email")}
                aria-invalid={!!errors.email}
                required
              />
            </Field>

            <Field id="cf-phone" label="Phone (optional)">
              <input
                id="cf-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 …"
                className={inputClass}
                value={fields.phone}
                onChange={set("phone")}
              />
            </Field>

            <Field
              id="cf-message"
              label="About your project"
              error={errors.message}
            >
              <textarea
                id="cf-message"
                rows={4}
                placeholder="Plot size, location, what you're dreaming of…"
                className={cn(
                  inputClass,
                  "resize-none",
                  errors.message && "border-terra"
                )}
                value={fields.message}
                onChange={set("message")}
                onBlur={blur("message")}
                aria-invalid={!!errors.message}
                required
              />
            </Field>

            {status === "error" && serverError && (
              <p
                role="alert"
                className="border border-terra/40 bg-terra/5 px-4 py-3 text-sm text-terra-deep [html.blueprint_&]:text-terra-soft"
              >
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              data-cursor="Send"
              className="btn-primary w-full justify-center disabled:cursor-wait disabled:opacity-60"
            >
              {status === "sending" ? "Sending…" : "Send message"}
              {status !== "sending" && <span aria-hidden>→</span>}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute"
      >
        {label}
      </label>
      <div className="mt-1">{children}</div>
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="pt-1.5 text-xs text-terra"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
