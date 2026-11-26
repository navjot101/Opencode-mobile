"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SERVICE_LABELS, type Booking } from "@/lib/types";
import {
  formatDateLong,
  formatSlot,
  googleCalendarUrl,
  whatsappConfirmUrl,
  type BookingSettings,
} from "./booking-utils";
import { CalendarIcon, WhatsAppIcon } from "./icons";

export default function SuccessView({
  booking,
  settings,
  onReset,
}: {
  booking: Booking;
  settings: BookingSettings;
  onReset: () => void;
}) {
  const firstName = booking.name.split(" ")[0];
  return (
    <div>
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:gap-8">
        <PenCheck />
        <div>
          <p className="eyebrow">Request received</p>
          <h2 className="display-lg mt-2 text-ink bp-ink">
            Thank you, {firstName}.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-mute bp-mute">
            Your consultation request is with the studio.{" "}
            <span className="text-ink bp-ink">
              Navpreet will personally confirm within 24 hours.
            </span>
          </p>
        </div>
      </div>

      {/* Booking summary */}
      <div className="mt-9 border border-ink/15 bg-ivory-soft p-6 bp-surface sm:p-8">
        <p className="eyebrow">Your consultation</p>
        <p className="mt-3 font-display text-2xl text-ink bp-ink sm:text-3xl">
          {SERVICE_LABELS[booking.service]}
        </p>
        <p className="mt-1 font-display text-lg text-ink-soft bp-mute sm:text-xl">
          {formatDateLong(booking.date)} · {formatSlot(booking.slot)}
        </p>
        <div className="hairline mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-ink-mute bp-mute">
          <span>
            Ref{" "}
            <span className="font-mono text-ink bp-ink">{booking.id}</span>
          </span>
          <span className="inline-flex items-center gap-2 border border-brass/60 px-3 py-1.5 text-[10px] uppercase tracking-widest2 text-brass bp-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
            Pending confirmation
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-7 flex flex-wrap gap-3">
        <a
          href={googleCalendarUrl(booking, settings.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline"
        >
          <CalendarIcon /> Add to calendar
        </a>
        <a
          href={whatsappConfirmUrl(booking, settings.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          <WhatsAppIcon /> Confirm on WhatsApp
        </a>
      </div>

      <p className="mt-6 max-w-md text-xs leading-relaxed text-ink-mute bp-mute">
        Keep the reference handy. If plans change, reply on WhatsApp or call{" "}
        <a
          href={`tel:${settings.phone.replace(/\s/g, "")}`}
          className="text-ink bp-ink underline underline-offset-4"
        >
          {settings.phone}
        </a>{" "}
        and we&apos;ll reschedule — no fee, no fuss.
      </p>

      <button
        type="button"
        onClick={onReset}
        className="mt-8 text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute underline-offset-4 transition-colors hover:text-terra hover:underline"
      >
        Book another consultation
      </button>
    </div>
  );
}

/** Pen-stroke circle + check, drawn on mount. Static when reduced motion. */
function PenCheck() {
  const reduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 96 96"
      className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"
      aria-hidden="true"
    >
      <motion.circle
        cx="48"
        cy="48"
        r="44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-brass"
        transform="rotate(-90 48 48)"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: "easeInOut" }}
      />
      <motion.path
        d="M30 50.5 L43 63 L67 35.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-terra bp-accent"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{
          delay: reduced ? 0 : 0.55,
          duration: reduced ? 0 : 0.45,
          ease: "easeOut",
        }}
      />
    </svg>
  );
}
