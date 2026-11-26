"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  MONTHS,
  WEEKDAYS,
  dateStr,
  formatDateLong,
  formatSlot,
  parseDateStr,
  todayStr,
} from "./booking-utils";
import { ArrowLeft, ArrowRight } from "./icons";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SlotsResponse {
  slots?: string[];
  blocked?: boolean;
  error?: string;
}

export default function DateTimeStep({
  blockedDates,
  date,
  slot,
  refreshKey,
  onDate,
  onSlot,
  onBack,
  onNext,
}: {
  blockedDates: string[];
  date: string | null;
  slot: string | null;
  /** Bumped by the parent after a 409 to force a fresh availability fetch. */
  refreshKey: number;
  onDate: (d: string) => void;
  onSlot: (s: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const reduced = useReducedMotion();
  const today = todayStr();
  const blockedSet = useMemo(() => new Set(blockedDates), [blockedDates]);

  // Only the current + next month are bookable.
  const [monthOffset, setMonthOffset] = useState(() => {
    if (!date) return 0;
    const now = new Date();
    const d = parseDateStr(date);
    const diff =
      (d.getFullYear() - now.getFullYear()) * 12 +
      (d.getMonth() - now.getMonth());
    return diff >= 1 ? 1 : 0;
  });
  const [monthDir, setMonthDir] = useState(1);

  const [slots, setSlots] = useState<string[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  // Keep the latest slot without re-triggering the fetch effect.
  const slotRef = useRef(slot);
  slotRef.current = slot;

  const now = new Date();
  const view = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = view.getFullYear();
  const month = view.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // ── Availability fetch ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!date) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    setSlots(null);
    setClosed(false);

    fetch(`/api/slots?date=${encodeURIComponent(date)}`, {
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const data: SlotsResponse | null = await res
          .json()
          .catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error ?? "Couldn't load open times.");
        }
        const list = Array.isArray(data?.slots) ? data.slots : [];
        setSlots(list);
        setClosed(Boolean(data?.blocked));
        // A previously chosen slot may have been taken while the client was
        // on the details step — drop it so it can't be submitted stale.
        if (slotRef.current && !list.includes(slotRef.current)) {
          onSlot(null);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Couldn't load open times — please try again."
        );
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, refreshKey, retryKey]);

  function changeMonth(delta: number) {
    const next = Math.min(1, Math.max(0, monthOffset + delta));
    if (next === monthOffset) return;
    setMonthDir(delta);
    setMonthOffset(next);
  }

  const chipVariants = {
    hidden: { opacity: 0, y: reduced ? 0 : 12 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div>
      {/* Blueprint-mode state cues: bp-surface flattens bg/border overrides,
          so selected day/chip get a glow outline + text via these hooks. */}
      <style>{`
        html.blueprint .bk-day:hover:enabled { background: rgba(127,168,224,0.14); }
        html.blueprint .bk-day[aria-pressed="true"],
        html.blueprint .bk-chip[aria-pressed="true"] {
          border-color: #7fa8e0 !important;
          color: #7fa8e0 !important;
        }
      `}</style>
      <p className="eyebrow">Step 02 — Pick a day &amp; time</p>

      <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* ── Calendar ─────────────────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              disabled={monthOffset === 0}
              aria-label="Previous month"
              className="grid h-11 w-11 place-items-center border border-ink/15 bp-surface text-ink bp-ink transition-colors hover:border-terra hover:text-terra disabled:pointer-events-none disabled:opacity-30"
            >
              <ArrowLeft />
            </button>
            <p
              className="font-display text-xl text-ink bp-ink"
              aria-live="polite"
            >
              {MONTHS[month]} {year}
            </p>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              disabled={monthOffset === 1}
              aria-label="Next month"
              className="grid h-11 w-11 place-items-center border border-ink/15 bp-surface text-ink bp-ink transition-colors hover:border-terra hover:text-terra disabled:pointer-events-none disabled:opacity-30"
            >
              <ArrowRight />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((w) => (
              <span
                key={w}
                className="grid h-6 place-items-center text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute"
              >
                {w}
              </span>
            ))}
          </div>

          <div className="relative overflow-hidden">
            <AnimatePresence mode="wait" custom={monthDir} initial={false}>
              <motion.div
                key={`${year}-${month}`}
                custom={monthDir}
                initial={{ opacity: 0, x: reduced ? 0 : monthDir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduced ? 0 : monthDir * -24 }}
                transition={{ duration: reduced ? 0.12 : 0.28, ease: EASE }}
                className="grid grid-cols-7 gap-1"
                role="group"
                aria-label={`Days in ${MONTHS[month]} ${year}`}
              >
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <span key={`blank-${i}`} className="h-11" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const ds = dateStr(year, month + 1, day);
                  const isPast = ds < today;
                  const isBlocked = blockedSet.has(ds);
                  const disabled = isPast || isBlocked;
                  const isSel = ds === date;
                  const isToday = ds === today;
                  return (
                    <button
                      key={ds}
                      type="button"
                      disabled={disabled}
                      onClick={() => onDate(ds)}
                      aria-pressed={isSel}
                      aria-current={isToday ? "date" : undefined}
                      aria-label={`${day} ${MONTHS[month]} ${year}${
                        isBlocked ? " — studio closed" : ""
                      }`}
                      className={cn(
                        "bk-day relative grid h-11 place-items-center border border-transparent text-sm transition-colors duration-200",
                        disabled
                          ? "cursor-not-allowed opacity-30 text-ink-mute bp-mute"
                          : "text-ink bp-ink hover:bg-ivory-deep",
                        isBlocked && !isPast && "line-through decoration-terra/60",
                        isSel &&
                          "bg-ink font-medium text-ivory bp-surface hover:bg-ink",
                        isToday && !isSel && "font-medium text-terra bp-accent"
                      )}
                    >
                      {day}
                      {isToday && (
                        <span
                          className={cn(
                            "absolute bottom-1 h-1 w-1 rounded-full",
                            isSel ? "bg-ivory" : "bg-terra"
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-3 flex gap-5 text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-terra" /> Today
            </span>
            <span className="flex items-center gap-1.5">
              <span className="line-through decoration-terra/60">31</span>{" "}
              Closed
            </span>
          </div>
        </div>

        {/* ── Slots ────────────────────────────────────────────────────── */}
        <div>
          <p className="eyebrow">Open times</p>
          <h3 className="mt-2 font-display text-xl text-ink bp-ink">
            {date ? formatDateLong(date) : "Pick a day"}
          </h3>

          {!date && (
            <p className="mt-4 max-w-xs text-sm text-ink-mute bp-mute">
              Choose a date to see open consultation times. All times are IST,
              Monday to Saturday.
            </p>
          )}

          {date && loading && (
            <div className="mt-4 flex flex-wrap gap-2" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="h-11 w-24 animate-pulse bg-ink/10"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          )}
          {date && loading && (
            <p className="sr-only" role="status">
              Loading open times…
            </p>
          )}

          {date && !loading && error && (
            <div
              role="alert"
              className="mt-4 border border-terra/40 bg-terra/5 px-4 py-3 text-sm text-terra-deep bp-accent"
            >
              {error}{" "}
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          )}

          {date && !loading && !error && slots && slots.length === 0 && (
            <p className="mt-4 max-w-xs text-sm text-ink-mute bp-mute">
              {closed
                ? "Studio is closed this day — try another."
                : "Fully booked this day — try another."}
            </p>
          )}

          {date && !loading && !error && slots && slots.length > 0 && (
            <motion.ul
              key={`${date}-${refreshKey}-${retryKey}`}
              className="mt-4 flex flex-wrap gap-2"
              initial="hidden"
              animate="show"
              variants={{
                show: {
                  transition: {
                    staggerChildren: reduced ? 0 : 0.05,
                    delayChildren: reduced ? 0 : 0.05,
                  },
                },
              }}
            >
              {slots.map((s) => (
                <motion.li
                  key={s}
                  variants={chipVariants}
                  transition={{ duration: reduced ? 0 : 0.35, ease: EASE }}
                >
                  <button
                    type="button"
                    onClick={() => onSlot(s)}
                    aria-pressed={slot === s}
                    className={cn(
                      "bk-chip min-h-[44px] border px-4 text-sm transition-colors duration-200",
                      slot === s
                        ? "border-ink bg-ink text-ivory bp-surface"
                        : "border-ink/20 bp-surface text-ink bp-ink hover:border-terra hover:text-terra"
                    )}
                  >
                    {formatSlot(s)}
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}

          {date && slot && (
            <p className="mt-5 text-xs text-ink-mute bp-mute">
              {formatDateLong(date)} · {formatSlot(slot)} — held for you while
              you fill in your details.
            </p>
          )}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-4">
        <button type="button" className="btn-outline" onClick={onBack}>
          <ArrowLeft /> Back
        </button>
        <button
          type="button"
          className="btn-primary disabled:pointer-events-none disabled:opacity-40"
          disabled={!date || !slot}
          onClick={onNext}
        >
          Continue <ArrowRight />
        </button>
      </div>
    </div>
  );
}
