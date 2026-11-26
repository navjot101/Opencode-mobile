"use client";

// Messages — contact inbox with read state and reply links.

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ContactMessage } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import { ConfirmButton, EmptyState, smallBtn } from "./ui";
import { IconChevron, IconMail, IconPhone } from "./icons";

export default function Messages() {
  const { db, mutate } = useAdmin();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [onlyUnread, setOnlyUnread] = useState(false);

  const messages = db.messages.filter((m) => !onlyUnread || !m.read);
  const unread = db.messages.filter((m) => !m.read).length;

  async function setRead(m: ContactMessage, read: boolean) {
    setBusyId(m.id);
    await mutate(
      "/api/admin/messages",
      "PATCH",
      { id: m.id, read },
      read ? "Marked as read" : "Marked as unread"
    );
    setBusyId(null);
  }

  async function remove(m: ContactMessage) {
    setBusyId(m.id);
    await mutate(
      "/api/admin/messages",
      "DELETE",
      { id: m.id },
      "Message deleted"
    );
    setBusyId(null);
  }

  function toggleOpen(m: ContactMessage) {
    const opening = expanded !== m.id;
    setExpanded(opening ? m.id : null);
    if (opening && !m.read) void setRead(m, true);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="display-lg mt-1">Messages</h1>
        </div>
        <button
          type="button"
          onClick={() => setOnlyUnread((s) => !s)}
          className={cn(
            smallBtn,
            onlyUnread && "border-ink bg-ink text-ivory hover:text-ivory"
          )}
        >
          {onlyUnread ? "Showing unread" : `Unread only · ${unread}`}
        </button>
      </header>

      {messages.length === 0 ? (
        <EmptyState
          title={onlyUnread ? "No unread messages" : "Inbox is empty"}
          hint="Messages sent through the contact form appear here."
        />
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => {
            const open = expanded === m.id;
            const busy = busyId === m.id;
            return (
              <li
                key={m.id}
                className={cn(
                  "border bg-white/40",
                  m.read ? "border-ink/15" : "border-terra/50"
                )}
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleOpen(m)}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        m.read ? "bg-ink/15" : "bg-terra"
                      )}
                    />
                    <IconChevron
                      className={cn(
                        "h-4 w-4 shrink-0 text-ink-mute transition-transform duration-300",
                        open && "rotate-180"
                      )}
                    />
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-sm",
                          m.read ? "text-ink-soft" : "font-semibold"
                        )}
                      >
                        {m.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-mute">
                        {m.email} · {formatDate(m.createdAt)}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setRead(m, !m.read)}
                      className={smallBtn}
                    >
                      {m.read ? "Mark unread" : "Mark read"}
                    </button>
                    <ConfirmButton busy={busy} onConfirm={() => remove(m)} />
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
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                          {m.message}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-4 text-[12px]">
                          <a
                            href={`mailto:${m.email}?subject=${encodeURIComponent(
                              "Re: your message to Studio Navpreet Kaur"
                            )}`}
                            className="inline-flex items-center gap-2 hover:text-terra"
                          >
                            <IconMail className="h-3.5 w-3.5" /> Reply by email
                          </a>
                          {m.phone ? (
                            <a
                              href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}
                              className="inline-flex items-center gap-2 hover:text-terra"
                            >
                              <IconPhone className="h-3.5 w-3.5" /> {m.phone}
                            </a>
                          ) : null}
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