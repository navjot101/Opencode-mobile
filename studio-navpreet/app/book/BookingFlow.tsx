"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Booking, ServiceType } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { BookingSettings } from "./booking-utils";
import ServiceStep from "./ServiceStep";
import DateTimeStep from "./DateTimeStep";
import DetailsStep, { type DetailsValues } from "./DetailsStep";
import SuccessView from "./SuccessView";
import { CheckSmall } from "./icons";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STEPS = ["Service", "Time", "Details"];

export default function BookingFlow({
  settings,
}: {
  settings: BookingSettings;
}) {
  const reduced = useReducedMotion();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [service, setService] = useState<ServiceType | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [slotsKey, setSlotsKey] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  const goTo = useCallback(
    (next: number) => {
      setDir(next > step ? 1 : -1);
      setStep(next);
    },
    [step]
  );

  // On mobile, keep the wizard in view when the step changes (never on load).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (window.innerWidth >= 1024) return;
    topRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  }, [step, booking, reduced]);

  // Toast auto-dismiss.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleSubmit(details: DetailsValues) {
    if (!service || !date || !slot || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, service, date, slot }),
      });
      const data: { booking?: Booking; error?: string } = await res
        .json()
        .catch(() => ({}));

      if (res.status === 201 && data.booking) {
        setBooking(data.booking);
        return;
      }
      if (res.status === 409 && data.error === "slot-taken") {
        // Someone beat them to it — bounce back to step 2 with fresh slots.
        setSlot(null);
        setSlotsKey((k) => k + 1);
        setToast(
          "That time was just booked by another client — please pick a fresh slot."
        );
        setDir(-1);
        setStep(1);
        return;
      }
      setSubmitError(
        data.error ?? "Something went wrong — please try again in a moment."
      );
    } catch {
      setSubmitError(
        "Couldn't reach the studio — check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setBooking(null);
    setService(null);
    setDate(null);
    setSlot(null);
    setSubmitError(null);
    setDir(-1);
    setStep(0);
  }

  const progress = booking ? 1 : (step + 1) / STEPS.length;

  return (
    <div>
      {/* ── Progress: labels + thin brass line ─────────────────────────── */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          {STEPS.map((label, i) => {
            const state =
              booking || i < step ? "done" : i === step ? "current" : "todo";
            const clickable = !booking && i < step;
            return (
              <button
                key={label}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && goTo(i)}
                aria-current={
                  !booking && i === step ? "step" : undefined
                }
                className={cn(
                  "flex items-baseline gap-2 text-[11px] uppercase tracking-widest2 transition-colors",
                  state === "todo"
                    ? "text-ink-mute/70 bp-mute"
                    : "text-ink bp-ink",
                  clickable && "hover:text-terra"
                )}
              >
                <span
                  className={cn(
                    "font-display text-sm",
                    state !== "todo"
                      ? "text-terra bp-accent"
                      : "text-ink-mute/60 bp-mute"
                  )}
                >
                  {`0${i + 1}`}
                </span>
                {label}
                {state === "done" && (
                  <CheckSmall className="h-3 w-3 self-center text-brass" />
                )}
              </button>
            );
          })}
        </div>
        <div className="hairline relative mt-3">
          <motion.div
            className="absolute inset-x-0 -top-px h-px origin-left bg-brass"
            initial={false}
            animate={{ scaleX: progress }}
            transition={{ duration: reduced ? 0 : 0.6, ease: EASE }}
          />
        </div>
      </div>

      {/* ── Steps ──────────────────────────────────────────────────────── */}
      <div ref={topRef} className="mt-10 scroll-mt-28">
        <div className="relative overflow-hidden p-1 -m-1">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={booking ? "success" : step}
              custom={dir}
              variants={{
                enter: (d: number) => ({
                  x: reduced ? 0 : d * 56,
                  opacity: 0,
                }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({
                  x: reduced ? 0 : d * -56,
                  opacity: 0,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduced ? 0.15 : 0.45, ease: EASE }}
            >
              {booking ? (
                <SuccessView
                  booking={booking}
                  settings={settings}
                  onReset={reset}
                />
              ) : step === 0 ? (
                <ServiceStep
                  selected={service}
                  onSelect={setService}
                  onNext={() => goTo(1)}
                />
              ) : step === 1 ? (
                <DateTimeStep
                  blockedDates={settings.blockedDates}
                  date={date}
                  slot={slot}
                  refreshKey={slotsKey}
                  onDate={(d) => {
                    setDate(d);
                    setSlot(null);
                  }}
                  onSlot={setSlot}
                  onBack={() => goTo(0)}
                  onNext={() => goTo(2)}
                />
              ) : service && date && slot ? (
                <DetailsStep
                  service={service}
                  date={date}
                  slot={slot}
                  submitting={submitting}
                  error={submitError}
                  onBack={() => goTo(1)}
                  onSubmit={handleSubmit}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Toast (409 slot-taken etc.) ────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex justify-center px-5">
            <motion.div
              role="status"
              initial={{ y: reduced ? 0 : 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduced ? 0 : 24, opacity: 0 }}
              transition={{ duration: reduced ? 0.15 : 0.35, ease: EASE }}
              className="pointer-events-auto max-w-md border border-brass/50 bg-ink px-5 py-4 text-sm text-ivory shadow-xl bp-surface"
            >
              {toast}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
