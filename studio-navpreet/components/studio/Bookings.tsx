"use client";

// Bookings — filterable list with status actions and expandable client details.

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Booking, BookingStatus } from "@/lib/types";
import { SERVICE_LABELS } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import { ConfirmButton, EmptyState, StatusChip, smallBtn } from "./ui";
import { IconChevron, IconMail, IconPhone, IconChat } from "./icons";

const FILTERS: ("all" | BookingStatus)[] = [
  "all",
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

/** wa.me needs digits with country code; assume Indian 10-digit numbers. */
function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function Bookings() {
  const { db, mutate } = useAdmin();
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const bookings = db.bookings.filter(
    (b) => filter === "all" || b.status === filter
  );

  const counts = FILTERS.reduce<Record<string, number>>((acc, f) => {
    acc[f] =
      f === "all"
        ? db.bookings.length
        : db.bookings.filter((b) => b.status === f).length;
    return acc;
  }, {});

  async function setStatus(b: Booking, status: BookingStatus) {
    setBusyId(b.id);
    await mutate(
      "/api/admin/bookings",
      "PATCH",
      { id: b.id, status },
      `Booking ${status}`
    );
    setBusyId(null);
  }

  async function remove(b: Booking) {
    setBusyId(b.id);
    await mutate("/api/admin/bookings", "DELETE", { id: b.id }, "Booking deleted");
    setBusyId(null);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Consultations</p>
          <h1 className="display-lg mt-1">Bookings</h1>
        </div>
        <p className="text-[11px] uppercase tracking-widest2 text-ink-mute">
          {db.bookings.length} total
        </p>
      </header>

      {/* status filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              "shrink-0 whitespace-nowrap border px-3 py-1.5 text-[10px] uppercase tracking-widest2 transition-colors",
              filter === f
                ? "border-ink bg-ink text-ivory"
                : "border-ink/20 text-ink-mute hover:border-ink/50"
            )}
          >
            {f} · {counts[f]}
          </button>
        ))}
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          title={filter === "all" ? "No bookings yet" : `No ${filter} bookings`}
          hint="Requests made through the booking page land here instantly."
        />
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const open = expanded === b.id;
            const busy = busyId === b.id;
            return (
              <li key={b.id} className="border border-ink/15 bg-white/40">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : b.id)}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <IconChevron
                      className={cn(
                        "h-4 w-4 shrink-0 text-ink-mute transition-transform duration-300",
                        open && "rotate-180"
                      )}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{b.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-mute">
                        {SERVICE_LABELS[b.service]} · {formatDate(b.date)} ·{" "}
                        {b.slot}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <StatusChip status={b.status} />
                    {b.status === "pending" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(b, "confirmed")}
                        className={cn(smallBtn, "border-emerald-600/40 text-emerald-700 hover:border-emerald-700 hover:text-emerald-800")}
                      >
                        Confirm
                      </button>
                    ) : null}
                    {b.status === "confirmed" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(b, "completed")}
                        className={smallBtn}
                      >
                        Complete
                      </button>
                    ) : null}
                    {b.status !== "cancelled" && b.status !== "completed" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(b, "cancelled")}
                        className={smallBtn}
                      >
                        Cancel
                      </button>
                    ) : null}
                    <ConfirmButton busy={busy} onConfirm={() => remove(b)} />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-ink/10 px-4 py-4">
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <div className="space-y-2 text-[12px]">
                            <p className="text-[10px] uppercase tracking-widest2 text-ink-mute">
                              Contact
                            </p>
                            <a
                              href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
                              className="flex items-center gap-2 hover:text-terra"
                            >
                              <IconPhone className="h-3.5 w-3.5" /> {b.phone}
                            </a>
                            <a
                              href={`mailto:${b.email}`}
                              className="flex items-center gap-2 break-all hover:text-terra"
                            >
                              <IconMail className="h-3.5 w-3.5" /> {b.email}
                            </a>
                            <a
                              href={`https://wa.me/${waNumber(b.phone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 hover:text-terra"
                            >
                              <IconChat className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                          </div>
                          <div className="space-y-2 text-[12px]">
                            <p className="text-[10px] uppercase tracking-widest2 text-ink-mute">
                              Project brief
                            </p>
                            <p>
                              <span className="text-ink-mute">Plot size:</span>{" "}
                              {b.plotSize || "—"}
                            </p>
                            <p>
                              <span className="text-ink-mute">Budget:</span>{" "}
                              {b.budget || "—"}
                            </p>
                            <p>
                              <span className="text-ink-mute">Location:</span>{" "}
                              {b.location || "—"}
                            </p>
                          </div>
                          <div className="space-y-2 text-[12px]">
                            <p className="text-[10px] uppercase tracking-widest2 text-ink-mute">
                              Notes
                            </p>
                            <p className="leading-relaxed text-ink-soft">
                              {b.notes || "No notes provided."}
                            </p>
                            <p className="text-[10px] text-ink-mute/70">
                              Received {formatDate(b.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}