"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SERVICE_LABELS, type ServiceType } from "@/lib/types";
import { cn } from "@/lib/utils";
import ServiceIcon from "./ServiceIcon";
import { ArrowRight } from "./icons";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const ORDER: ServiceType[] = [
  "new-home",
  "renovation",
  "interiors",
  "commercial",
  "3d-visualization",
];

const BLURBS: Record<ServiceType, string> = {
  "new-home": "From plot study to handover — a home shaped around your family.",
  renovation: "Surgical changes to light, layout and facade — without rebuilding.",
  interiors: "Warm, durable rooms with custom joinery and honest materials.",
  commercial: "Retail, offices and facades with a crafted identity.",
  "3d-visualization": "Walk through your home before a single brick is laid.",
};

export default function ServiceStep({
  selected,
  onSelect,
  onNext,
}: {
  selected: ServiceType | null;
  onSelect: (s: ServiceType) => void;
  onNext: () => void;
}) {
  const reduced = useReducedMotion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Roving-tabindex radio group: arrows move + select, Home/End jump.
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    let next: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight")
      next = (i + 1) % ORDER.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft")
      next = (i - 1 + ORDER.length) % ORDER.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ORDER.length - 1;
    if (next === null) return;
    e.preventDefault();
    onSelect(ORDER[next]);
    refs.current[next]?.focus();
  }

  return (
    <div>
      <p className="eyebrow">Step 01 — What are we designing?</p>
      <div
        role="radiogroup"
        aria-label="Choose a service"
        className="mt-5 space-y-3"
      >
        {ORDER.map((s, i) => {
          const isSel = selected === s;
          return (
            <motion.button
              key={s}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSel}
              tabIndex={
                isSel || (selected === null && i === 0) ? 0 : -1
              }
              onClick={() => onSelect(s)}
              onKeyDown={(e) => onKeyDown(e, i)}
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduced ? 0 : 0.5,
                delay: reduced ? 0 : i * 0.06,
                ease: EASE,
              }}
              className={cn(
                "group flex w-full items-center gap-4 border px-4 py-4 text-left transition-colors duration-300 sm:gap-5 sm:px-6",
                isSel
                  ? "border-terra/70 bg-ivory-soft bp-surface"
                  : "border-ink/15 bp-surface hover:border-ink/40"
              )}
            >
              <span className="hidden w-6 shrink-0 font-display text-sm text-ink-mute/70 bp-mute sm:block">
                {`0${i + 1}`}
              </span>
              <span
                className={cn(
                  "grid h-12 w-12 shrink-0 place-items-center border transition-colors duration-300",
                  isSel
                    ? "border-terra/60 text-terra bp-accent"
                    : "border-ink/20 text-ink-soft bp-ink group-hover:border-ink/40"
                )}
              >
                <ServiceIcon type={s} className="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg leading-snug text-ink bp-ink sm:text-xl">
                  {SERVICE_LABELS[s]}
                </span>
                <span className="mt-0.5 block text-xs text-ink-mute bp-mute sm:text-sm">
                  {BLURBS[s]}
                </span>
              </span>
              <span
                className={cn(
                  "ml-auto grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                  isSel
                    ? "border-terra text-terra bp-accent"
                    : "border-ink/30 text-transparent"
                )}
              >
                {isSel && (
                  <motion.span
                    initial={reduced ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
                    className="h-2.5 w-2.5 rounded-full bg-current"
                  />
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-ink-mute bp-mute">
          45-minute consultation · at the studio or on a video call
        </p>
        <button
          type="button"
          className="btn-primary disabled:pointer-events-none disabled:opacity-40"
          disabled={!selected}
          onClick={onNext}
        >
          Continue <ArrowRight />
        </button>
      </div>
    </div>
  );
}
