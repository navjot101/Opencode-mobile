"use client";

// Settings — studio identity, contact, availability, stats/services/testimonials,
// and the home-page hero 3D model.

import { useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { Settings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import UploadZone from "./UploadZone";
import ModelPreview from "./ModelPreview";
import {
  Chip,
  Field,
  Panel,
  inputCls,
  smallBtn,
  splitList,
  splitParagraphs,
} from "./ui";
import { IconEye, IconPlus, IconX } from "./icons";

interface Draft {
  studioName: string;
  tagline: string;
  bio: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  slotTimes: string;
  blockedDates: string[];
  stats: { label: string; value: string; suffix: string }[];
  services: { title: string; description: string; icon: string }[];
  testimonials: { quote: string; name: string; detail: string }[];
  heroModelUrl: string;
}

function draftFrom(s: Settings): Draft {
  return {
    studioName: s.studioName,
    tagline: s.tagline,
    bio: s.bio.join("\n\n"),
    phone: s.phone,
    whatsapp: s.whatsapp,
    email: s.email,
    address: s.address,
    instagram: s.instagram,
    slotTimes: s.slotTimes.join(", "),
    blockedDates: [...s.blockedDates],
    stats: s.stats.map((x) => ({
      label: x.label,
      value: String(x.value),
      suffix: x.suffix,
    })),
    services: s.services.map((x) => ({ ...x })),
    testimonials: s.testimonials.map((x) => ({ ...x })),
    heroModelUrl: s.heroModelUrl ?? "",
  };
}

export default function SettingsTab() {
  const { db, request, refresh, notify } = useAdmin();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(db.settings));
  const [saving, setSaving] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [preview, setPreview] = useState(false);
  const original = useRef<string>(JSON.stringify(draftFrom(db.settings)));

  const dirty = JSON.stringify(draft) !== original.current;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function addBlockedDate() {
    if (!newDate || draft.blockedDates.includes(newDate)) return;
    set("blockedDates", [...draft.blockedDates, newDate].sort());
    setNewDate("");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      await request("/api/admin/settings", "PATCH", {
        studioName: draft.studioName,
        tagline: draft.tagline,
        bio: splitParagraphs(draft.bio),
        phone: draft.phone,
        whatsapp: draft.whatsapp,
        email: draft.email,
        address: draft.address,
        instagram: draft.instagram,
        slotTimes: splitList(draft.slotTimes),
        blockedDates: draft.blockedDates,
        stats: draft.stats.map((s) => ({
          label: s.label,
          value: Number(s.value) || 0,
          suffix: s.suffix,
        })),
        services: draft.services,
        testimonials: draft.testimonials,
        heroModelUrl: draft.heroModelUrl,
      });
      await refresh();
      original.current = JSON.stringify(draft);
      notify("Settings saved");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save settings", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Configuration</p>
          <h1 className="display-lg mt-1">Settings</h1>
        </div>
        <div className="flex items-center gap-3">
          {dirty ? <Chip tone="terra">Unsaved changes</Chip> : null}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="btn-primary !px-6 !py-2.5 !text-[11px]"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        {/* ── Identity ─────────────────────────────────────────────── */}
        <Panel eyebrow="Identity" title="Studio">
          <div className="space-y-4">
            <Field label="Studio name">
              <input
                className={inputCls}
                value={draft.studioName}
                onChange={(e) => set("studioName", e.target.value)}
              />
            </Field>
            <Field label="Tagline">
              <input
                className={inputCls}
                value={draft.tagline}
                onChange={(e) => set("tagline", e.target.value)}
              />
            </Field>
            <Field label="Bio paragraphs" hint="Separate paragraphs with a blank line.">
              <textarea
                className={cn(inputCls, "min-h-40 resize-y")}
                value={draft.bio}
                onChange={(e) => set("bio", e.target.value)}
              />
            </Field>
          </div>
        </Panel>

        {/* ── Contact ──────────────────────────────────────────────── */}
        <Panel eyebrow="Reach us" title="Contact details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone">
              <input
                className={inputCls}
                value={draft.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </Field>
            <Field label="WhatsApp" hint="Digits with country code, e.g. 919812345678">
              <input
                className={inputCls}
                value={draft.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={inputCls}
                value={draft.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </Field>
            <Field label="Instagram URL">
              <input
                className={inputCls}
                value={draft.instagram}
                onChange={(e) => set("instagram", e.target.value)}
              />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <textarea
                className={cn(inputCls, "min-h-16 resize-y")}
                value={draft.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </Field>
          </div>
        </Panel>

        {/* ── Availability ─────────────────────────────────────────── */}
        <Panel eyebrow="Booking" title="Availability">
          <div className="space-y-4">
            <Field label="Daily slot times" hint="Comma-separated, e.g. 10:00, 11:30, 14:00">
              <input
                className={inputCls}
                value={draft.slotTimes}
                onChange={(e) => set("slotTimes", e.target.value)}
              />
            </Field>
            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-widest2 text-ink-mute">
                Blocked dates
              </span>
              <div className="flex gap-2">
                <input
                  type="date"
                  className={cn(inputCls, "max-w-48")}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
                <button
                  type="button"
                  onClick={addBlockedDate}
                  disabled={!newDate}
                  className={smallBtn}
                >
                  <IconPlus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {draft.blockedDates.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {draft.blockedDates.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 border border-ink/20 bg-white/60 px-2 py-1 text-[11px]"
                    >
                      {d}
                      <button
                        type="button"
                        aria-label={`Unblock ${d}`}
                        onClick={() =>
                          set(
                            "blockedDates",
                            draft.blockedDates.filter((x) => x !== d)
                          )
                        }
                        className="text-ink-mute hover:text-red-700"
                      >
                        <IconX className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-ink-mute/80">
                  No blocked dates — all days accept bookings.
                </p>
              )}
            </div>
          </div>
        </Panel>

        {/* ── Hero model ───────────────────────────────────────────── */}
        <Panel eyebrow="Home page" title="Hero 3D model">
          <div className="space-y-3">
            <UploadZone
              kind="model"
              label="Drag & drop a .glb to replace the demo house"
              onUploaded={(url) => {
                set("heroModelUrl", url);
                notify("Hero model uploaded — remember to save");
              }}
            />
            <Field label="Model URL">
              <input
                className={inputCls}
                value={draft.heroModelUrl}
                onChange={(e) => set("heroModelUrl", e.target.value)}
                placeholder="Leave empty to use the procedural demo house"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!draft.heroModelUrl.trim()}
                onClick={() => setPreview(true)}
                className={smallBtn}
              >
                <IconEye className="h-3.5 w-3.5" /> Preview in 3D
              </button>
              {draft.heroModelUrl ? (
                <button
                  type="button"
                  onClick={() => set("heroModelUrl", "")}
                  className={smallBtn}
                >
                  <IconX className="h-3.5 w-3.5" /> Use demo house
                </button>
              ) : null}
            </div>
          </div>
        </Panel>
      </div>

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <Panel
        eyebrow="Numbers"
        title="Stats"
        actions={
          <button
            type="button"
            onClick={() =>
              set("stats", [...draft.stats, { label: "", value: "0", suffix: "" }])
            }
            className={smallBtn}
          >
            <IconPlus className="h-3.5 w-3.5" /> Add stat
          </button>
        }
      >
        {draft.stats.length === 0 ? (
          <p className="text-sm text-ink-mute">No stats yet.</p>
        ) : (
          <ul className="space-y-3">
            {draft.stats.map((s, i) => (
              <li
                key={i}
                className="grid gap-2 border border-ink/10 bg-white/40 p-3 sm:grid-cols-[1fr_110px_90px_auto]"
              >
                <input
                  className={inputCls}
                  value={s.label}
                  placeholder="Label"
                  onChange={(e) =>
                    set(
                      "stats",
                      draft.stats.map((x, j) =>
                        j === i ? { ...x, label: e.target.value } : x
                      )
                    )
                  }
                />
                <input
                  className={inputCls}
                  value={s.value}
                  placeholder="Value"
                  inputMode="numeric"
                  onChange={(e) =>
                    set(
                      "stats",
                      draft.stats.map((x, j) =>
                        j === i ? { ...x, value: e.target.value } : x
                      )
                    )
                  }
                />
                <input
                  className={inputCls}
                  value={s.suffix}
                  placeholder="Suffix"
                  onChange={(e) =>
                    set(
                      "stats",
                      draft.stats.map((x, j) =>
                        j === i ? { ...x, suffix: e.target.value } : x
                      )
                    )
                  }
                />
                <button
                  type="button"
                  aria-label="Remove stat"
                  onClick={() =>
                    set("stats", draft.stats.filter((_, j) => j !== i))
                  }
                  className="grid h-10 w-10 place-items-center border border-ink/20 hover:border-red-600 hover:text-red-700"
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* ── Services ───────────────────────────────────────────────── */}
      <Panel
        eyebrow="Offer"
        title="Services"
        actions={
          <button
            type="button"
            onClick={() =>
              set("services", [
                ...draft.services,
                { title: "", description: "", icon: "home" },
              ])
            }
            className={smallBtn}
          >
            <IconPlus className="h-3.5 w-3.5" /> Add service
          </button>
        }
      >
        {draft.services.length === 0 ? (
          <p className="text-sm text-ink-mute">No services yet.</p>
        ) : (
          <ul className="space-y-3">
            {draft.services.map((s, i) => (
              <li key={i} className="border border-ink/10 bg-white/40 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
                  <input
                    className={inputCls}
                    value={s.title}
                    placeholder="Service title"
                    onChange={(e) =>
                      set(
                        "services",
                        draft.services.map((x, j) =>
                          j === i ? { ...x, title: e.target.value } : x
                        )
                      )
                    }
                  />
                  <input
                    className={inputCls}
                    value={s.icon}
                    placeholder="Icon key"
                    onChange={(e) =>
                      set(
                        "services",
                        draft.services.map((x, j) =>
                          j === i ? { ...x, icon: e.target.value } : x
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label="Remove service"
                    onClick={() =>
                      set("services", draft.services.filter((_, j) => j !== i))
                    }
                    className="grid h-10 w-10 place-items-center border border-ink/20 hover:border-red-600 hover:text-red-700"
                  >
                    <IconX className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  className={cn(inputCls, "mt-2 min-h-16 resize-y")}
                  value={s.description}
                  placeholder="Description"
                  onChange={(e) =>
                    set(
                      "services",
                      draft.services.map((x, j) =>
                        j === i ? { ...x, description: e.target.value } : x
                      )
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* ── Testimonials ───────────────────────────────────────────── */}
      <Panel
        eyebrow="Kind words"
        title="Testimonials"
        actions={
          <button
            type="button"
            onClick={() =>
              set("testimonials", [
                ...draft.testimonials,
                { quote: "", name: "", detail: "" },
              ])
            }
            className={smallBtn}
          >
            <IconPlus className="h-3.5 w-3.5" /> Add testimonial
          </button>
        }
      >
        {draft.testimonials.length === 0 ? (
          <p className="text-sm text-ink-mute">No testimonials yet.</p>
        ) : (
          <ul className="space-y-3">
            {draft.testimonials.map((t, i) => (
              <li key={i} className="border border-ink/10 bg-white/40 p-3">
                <textarea
                  className={cn(inputCls, "min-h-16 resize-y")}
                  value={t.quote}
                  placeholder="Quote"
                  onChange={(e) =>
                    set(
                      "testimonials",
                      draft.testimonials.map((x, j) =>
                        j === i ? { ...x, quote: e.target.value } : x
                      )
                    )
                  }
                />
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    className={inputCls}
                    value={t.name}
                    placeholder="Client name"
                    onChange={(e) =>
                      set(
                        "testimonials",
                        draft.testimonials.map((x, j) =>
                          j === i ? { ...x, name: e.target.value } : x
                        )
                      )
                    }
                  />
                  <input
                    className={inputCls}
                    value={t.detail}
                    placeholder="Project / detail"
                    onChange={(e) =>
                      set(
                        "testimonials",
                        draft.testimonials.map((x, j) =>
                          j === i ? { ...x, detail: e.target.value } : x
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label="Remove testimonial"
                    onClick={() =>
                      set(
                        "testimonials",
                        draft.testimonials.filter((_, j) => j !== i)
                      )
                    }
                    className="grid h-10 w-10 place-items-center border border-ink/20 hover:border-red-600 hover:text-red-700"
                  >
                    <IconX className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AnimatePresence>
        {preview && draft.heroModelUrl.trim() ? (
          <ModelPreview
            url={draft.heroModelUrl.trim()}
            title="Hero model"
            onClose={() => setPreview(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}