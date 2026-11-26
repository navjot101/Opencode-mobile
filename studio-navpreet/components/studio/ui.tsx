"use client";

// Shared form + layout primitives for the studio console.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/lib/types";
import { IconTrash } from "./icons";

export const inputCls =
  "w-full border border-ink/20 bg-white/70 px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-mute/50 focus:border-terra";

export const smallBtn =
  "inline-flex items-center justify-center gap-1.5 border border-ink/25 px-3 py-1.5 text-[10px] uppercase tracking-widest2 text-ink-soft transition-colors hover:border-terra hover:text-terra disabled:pointer-events-none disabled:opacity-40";

export const dangerBtn =
  "inline-flex items-center justify-center gap-1.5 border border-ink/25 px-3 py-1.5 text-[10px] uppercase tracking-widest2 text-ink-soft transition-colors hover:border-red-600 hover:text-red-700 disabled:pointer-events-none disabled:opacity-40";

/** Labelled form field. */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1.5 block text-[10px] uppercase tracking-widest2 text-ink-mute">
        {label}
      </span>
      {children}
      {hint ? (
        <span className="mt-1 block text-[11px] leading-snug text-ink-mute/80">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

/** Editorial section panel. */
export function Panel({
  title,
  eyebrow,
  actions,
  children,
  className,
}: {
  title?: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-ink/15 bg-white/40", className)}>
      {title || eyebrow || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-4 py-3 md:px-5">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            {title ? (
              <h3 className="font-display text-lg font-light leading-tight">
                {title}
              </h3>
            ) : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className="p-4 md:p-5">{children}</div>
    </section>
  );
}

/** Toggle switch with label. */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group inline-flex items-center gap-2.5"
    >
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 border transition-colors duration-300",
          checked ? "border-terra bg-terra" : "border-ink/25 bg-ink/10"
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] h-3 w-3 bg-ivory shadow-sm transition-all duration-300 ease-swift",
            checked ? "left-[19px]" : "left-[3px]"
          )}
        />
      </span>
      <span className="text-[10px] uppercase tracking-widest2 text-ink-soft group-hover:text-ink">
        {label}
      </span>
    </button>
  );
}

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "border-amber-600/30 bg-amber-500/15 text-amber-700",
  confirmed: "border-emerald-600/30 bg-emerald-500/15 text-emerald-700",
  completed: "border-ink/20 bg-ink/5 text-ink-mute",
  cancelled: "border-red-600/30 bg-red-500/10 text-red-700",
};

export function StatusChip({ status }: { status: BookingStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-0.5 text-[9px] uppercase tracking-widest2",
        STATUS_STYLES[status]
      )}
    >
      {status}
    </span>
  );
}

export function Chip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "terra" | "brass" | "green";
}) {
  const tones = {
    neutral: "border-ink/20 text-ink-mute",
    terra: "border-terra/40 text-terra",
    brass: "border-brass/50 text-brass",
    green: "border-emerald-600/30 text-emerald-700",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-0.5 text-[9px] uppercase tracking-widest2",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="border border-dashed border-ink/25 px-6 py-12 text-center">
      <p className="font-display text-xl font-light text-ink-soft">{title}</p>
      {hint ? <p className="mt-2 text-sm text-ink-mute">{hint}</p> : null}
    </div>
  );
}

/** Two-step delete button: first click arms, second confirms. */
export function ConfirmButton({
  onConfirm,
  label = "Delete",
  busy = false,
  className,
}: {
  onConfirm: () => void;
  label?: string;
  busy?: boolean;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <button
      type="button"
      disabled={busy}
      className={cn(
        dangerBtn,
        armed && "border-red-600 bg-red-600 text-ivory hover:text-ivory",
        className
      )}
      onClick={() => {
        if (armed) {
          setArmed(false);
          if (timer.current) clearTimeout(timer.current);
          onConfirm();
          return;
        }
        setArmed(true);
        timer.current = setTimeout(() => setArmed(false), 2600);
      }}
    >
      <IconTrash className="h-3.5 w-3.5" />
      {armed ? "Sure?" : label}
    </button>
  );
}

/** Split a textarea into paragraphs on blank lines. */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Parse a comma-separated list into trimmed unique entries. */
export function splitList(text: string): string[] {
  return [...new Set(text.split(",").map((s) => s.trim()).filter(Boolean))];
}

/** Parse one-url-per-line textarea. */
export function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}