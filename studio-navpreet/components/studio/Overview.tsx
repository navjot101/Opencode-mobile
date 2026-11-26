"use client";

// Overview — key counts, upcoming consultations, quick actions.

import { useAdmin, type StudioTab } from "./AdminContext";
import { SERVICE_LABELS } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Chip, EmptyState, Panel, StatusChip } from "./ui";
import { IconCalendar, IconChat, IconCube, IconHero } from "./icons";

function today(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export default function Overview({
  onNavigate,
}: {
  onNavigate: (tab: StudioTab) => void;
}) {
  const { db } = useAdmin();

  const pending = db.bookings.filter((b) => b.status === "pending");
  const unread = db.messages.filter((m) => !m.read);
  const publishedPages = db.pages.filter((p) => p.published);

  const upcoming = db.bookings
    .filter(
      (b) =>
        b.date >= today() &&
        (b.status === "pending" || b.status === "confirmed")
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))
    .slice(0, 6);

  const stats = [
    {
      label: "Pending bookings",
      value: pending.length,
      tab: "bookings" as StudioTab,
      icon: <IconCalendar className="h-4 w-4" />,
      hot: pending.length > 0,
    },
    {
      label: "Projects",
      value: db.projects.length,
      tab: "projects" as StudioTab,
      icon: <IconCube className="h-4 w-4" />,
      hot: false,
    },
    {
      label: "Published pages",
      value: publishedPages.length,
      tab: "pages" as StudioTab,
      icon: <IconHero className="h-4 w-4" />,
      hot: false,
    },
    {
      label: "Unread messages",
      value: unread.length,
      tab: "messages" as StudioTab,
      icon: <IconChat className="h-4 w-4" />,
      hot: unread.length > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Console</p>
        <h1 className="display-lg mt-1">Good day, Navpreet.</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-mute">
          Everything on the site — bookings, projects, pages, journal and
          settings — is managed from here.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onNavigate(s.tab)}
            className="group border border-ink/15 bg-white/40 p-4 text-left transition-colors hover:border-terra/60 md:p-5"
          >
            <div className="flex items-center justify-between text-ink-mute">
              {s.icon}
              {s.hot ? <Chip tone="terra">Needs attention</Chip> : null}
            </div>
            <p className="mt-4 font-display text-4xl font-light leading-none group-hover:text-terra">
              {s.value}
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-widest2 text-ink-mute">
              {s.label}
            </p>
          </button>
        ))}
      </div>

      <Panel
        eyebrow="Schedule"
        title="Upcoming consultations"
        actions={
          <button
            type="button"
            onClick={() => onNavigate("bookings")}
            className="text-[10px] uppercase tracking-widest2 text-terra hover:text-terra-deep"
          >
            All bookings →
          </button>
        }
      >
        {upcoming.length === 0 ? (
          <EmptyState
            title="No upcoming consultations"
            hint="New booking requests from the site will appear here."
          />
        ) : (
          <ul className="divide-y divide-ink/10">
            {upcoming.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{b.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-mute">
                    {SERVICE_LABELS[b.service]} · {formatDate(b.date)} · {b.slot}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
                    className="text-[11px] text-ink-mute underline-offset-2 hover:text-terra hover:underline"
                  >
                    {b.phone}
                  </a>
                  <StatusChip status={b.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {unread.length > 0 ? (
        <Panel eyebrow="Inbox" title="Latest messages">
          <ul className="divide-y divide-ink/10">
            {unread.slice(0, 3).map((m) => (
              <li key={m.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <span className="shrink-0 text-[10px] text-ink-mute">
                    {formatDate(m.createdAt)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-mute">
                  {m.message}
                </p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onNavigate("messages")}
            className="mt-4 text-[10px] uppercase tracking-widest2 text-terra hover:text-terra-deep"
          >
            Open inbox →
          </button>
        </Panel>
      ) : null}
    </div>
  );
}