"use client";

// Projects — list + full editor with drag-drop .glb upload and 3D preview.

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Project } from "@/lib/types";
import { cn, slugify } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import UploadZone from "./UploadZone";
import ModelPreview from "./ModelPreview";
import {
  Chip,
  ConfirmButton,
  EmptyState,
  Field,
  Panel,
  Toggle,
  inputCls,
  smallBtn,
  splitLines,
  splitParagraphs,
} from "./ui";
import { IconCube, IconEdit, IconEye, IconPlus, IconX } from "./icons";

const CATEGORIES: Project["category"][] = [
  "Residential",
  "Interiors",
  "Commercial",
  "Concept",
];

interface Draft {
  id?: string;
  title: string;
  slug: string;
  category: Project["category"];
  location: string;
  year: string;
  area: string;
  summary: string;
  description: string;
  cover: string;
  gallery: string;
  modelUrl: string;
  featured: boolean;
  published: boolean;
}

function draftFrom(p: Project): Draft {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    category: p.category,
    location: p.location,
    year: p.year,
    area: p.area,
    summary: p.summary,
    description: p.description.join("\n\n"),
    cover: p.cover,
    gallery: p.gallery.join("\n"),
    modelUrl: p.modelUrl ?? "",
    featured: p.featured,
    published: p.published,
  };
}

const EMPTY: Draft = {
  title: "",
  slug: "",
  category: "Residential",
  location: "",
  year: "",
  area: "",
  summary: "",
  description: "",
  cover: "",
  gallery: "",
  modelUrl: "",
  featured: false,
  published: false,
};

export default function Projects() {
  const { db, request, refresh, mutate, notify } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const slugTouched = useRef(false);
  const original = useRef<string>("");

  function openEditor(p?: Project) {
    const d = p ? draftFrom(p) : { ...EMPTY };
    slugTouched.current = Boolean(p);
    original.current = JSON.stringify(d);
    setDraft(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  function onTitle(title: string) {
    setDraft((d) => {
      if (!d) return d;
      const slug = slugTouched.current ? d.slug : slugify(title);
      return { ...d, title, slug };
    });
  }

  const dirty = draft !== null && JSON.stringify(draft) !== original.current;

  async function save() {
    if (!draft || saving) return;
    if (!draft.title.trim()) {
      notify("Title is required", "error");
      return;
    }
    setSaving(true);
    const payload = {
      title: draft.title,
      slug: draft.slug,
      category: draft.category,
      location: draft.location,
      year: draft.year,
      area: draft.area,
      summary: draft.summary,
      description: splitParagraphs(draft.description),
      cover: draft.cover,
      gallery: splitLines(draft.gallery),
      modelUrl: draft.modelUrl,
      featured: draft.featured,
      published: draft.published,
    };
    try {
      if (draft.id) {
        await request("/api/admin/projects", "PATCH", {
          id: draft.id,
          ...payload,
        });
        await refresh();
        notify("Project saved");
        original.current = JSON.stringify(draft);
      } else {
        const created = await request<Project>(
          "/api/admin/projects",
          "POST",
          payload
        );
        await refresh();
        notify("Project created");
        const d = draftFrom(created);
        original.current = JSON.stringify(d);
        slugTouched.current = true;
        setDraft(d);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save project", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: Project) {
    setBusyId(p.id);
    const ok = await mutate(
      "/api/admin/projects",
      "DELETE",
      { id: p.id },
      "Project deleted"
    );
    if (ok && draft?.id === p.id) setDraft(null);
    setBusyId(null);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Portfolio</p>
          <h1 className="display-lg mt-1">Projects</h1>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="btn-primary !px-5 !py-2.5 !text-[11px]"
        >
          <IconPlus className="h-3.5 w-3.5" /> New project
        </button>
      </header>

      {/* ── Editor ─────────────────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {draft ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel
              eyebrow={draft.id ? "Editing" : "New project"}
              title={draft.title || "Untitled project"}
              actions={
                <>
                  {dirty ? <Chip tone="terra">Unsaved</Chip> : null}
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className={smallBtn}
                  >
                    <IconX className="h-3.5 w-3.5" /> Close
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="btn-primary !px-5 !py-2 !text-[10px]"
                  >
                    {saving ? "Saving…" : "Save project"}
                  </button>
                </>
              }
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Title">
                  <input
                    className={inputCls}
                    value={draft.title}
                    onChange={(e) => onTitle(e.target.value)}
                    placeholder="Kharar Courtyard House"
                  />
                </Field>
                <Field label="Slug" hint="Auto-generated from title; editable.">
                  <input
                    className={inputCls}
                    value={draft.slug}
                    onChange={(e) => {
                      slugTouched.current = true;
                      set("slug", e.target.value);
                    }}
                    placeholder="kharar-courtyard-house"
                  />
                </Field>
                <Field label="Category">
                  <select
                    className={inputCls}
                    value={draft.category}
                    onChange={(e) =>
                      set("category", e.target.value as Project["category"])
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Location">
                  <input
                    className={inputCls}
                    value={draft.location}
                    onChange={(e) => set("location", e.target.value)}
                    placeholder="Kharar, Punjab"
                  />
                </Field>
                <Field label="Year">
                  <input
                    className={inputCls}
                    value={draft.year}
                    onChange={(e) => set("year", e.target.value)}
                    placeholder="2026"
                  />
                </Field>
                <Field label="Area">
                  <input
                    className={inputCls}
                    value={draft.area}
                    onChange={(e) => set("area", e.target.value)}
                    placeholder="3,200 sq ft"
                  />
                </Field>
                <Field label="Summary" className="md:col-span-2">
                  <textarea
                    className={cn(inputCls, "min-h-20 resize-y")}
                    value={draft.summary}
                    onChange={(e) => set("summary", e.target.value)}
                    placeholder="One or two sentences shown on project cards."
                  />
                </Field>
                <Field
                  label="Description paragraphs"
                  hint="Separate paragraphs with a blank line."
                  className="md:col-span-2"
                >
                  <textarea
                    className={cn(inputCls, "min-h-36 resize-y")}
                    value={draft.description}
                    onChange={(e) => set("description", e.target.value)}
                  />
                </Field>
                <Field label="Cover image URL">
                  <input
                    className={inputCls}
                    value={draft.cover}
                    onChange={(e) => set("cover", e.target.value)}
                    placeholder="/uploads/… or https://…"
                  />
                </Field>
                <div className="flex flex-col justify-end gap-2">
                  <UploadZone
                    kind="image"
                    compact
                    label="Upload cover"
                    onUploaded={(url) => set("cover", url)}
                  />
                  {draft.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={draft.cover}
                      alt="Cover preview"
                      className="h-16 w-full border border-ink/15 object-cover"
                    />
                  ) : null}
                </div>
                <Field
                  label="Gallery image URLs"
                  hint="One URL per line."
                  className="md:col-span-2"
                >
                  <textarea
                    className={cn(inputCls, "min-h-24 resize-y font-mono text-[12px]")}
                    value={draft.gallery}
                    onChange={(e) => set("gallery", e.target.value)}
                  />
                </Field>
              </div>

              {/* ── 3D model ──────────────────────────────────────── */}
              <div className="mt-6 border-t border-ink/10 pt-5">
                <p className="eyebrow mb-3">3D Model</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <UploadZone
                    kind="model"
                    label="Drag & drop your .glb model"
                    onUploaded={(url) => {
                      set("modelUrl", url);
                      notify("Model uploaded — remember to save");
                    }}
                  />
                  <div className="space-y-3">
                    <Field label="Model URL">
                      <input
                        className={inputCls}
                        value={draft.modelUrl}
                        onChange={(e) => set("modelUrl", e.target.value)}
                        placeholder="/uploads/xyz.glb"
                      />
                    </Field>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!draft.modelUrl.trim()}
                        onClick={() => setPreview(draft.modelUrl.trim())}
                        className={smallBtn}
                      >
                        <IconEye className="h-3.5 w-3.5" /> Preview in 3D
                      </button>
                      {draft.modelUrl ? (
                        <button
                          type="button"
                          onClick={() => set("modelUrl", "")}
                          className={smallBtn}
                        >
                          <IconX className="h-3.5 w-3.5" /> Remove model
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-ink/10 pt-5">
                <Toggle
                  checked={draft.featured}
                  onChange={(v) => set("featured", v)}
                  label="Featured on home"
                />
                <Toggle
                  checked={draft.published}
                  onChange={(v) => set("published", v)}
                  label="Published"
                />
              </div>
            </Panel>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ── List ───────────────────────────────────────────────────── */}
      {db.projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          hint="Create your first project — add photos and a .glb walkthrough model."
        />
      ) : (
        <ul className="space-y-3">
          {db.projects.map((p) => (
            <li
              key={p.id}
              className={cn(
                "flex flex-wrap items-center gap-4 border border-ink/15 bg-white/40 px-4 py-3.5",
                draft?.id === p.id && "border-terra/60"
              )}
            >
              {p.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.cover}
                  alt=""
                  className="h-14 w-20 shrink-0 border border-ink/10 object-cover"
                />
              ) : (
                <div className="grid h-14 w-20 shrink-0 place-items-center border border-dashed border-ink/20 text-ink-mute">
                  <IconCube className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-ink-mute">
                  /projects/{p.slug} · {p.location || "—"} · {p.year || "—"}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Chip>{p.category}</Chip>
                  {p.featured ? <Chip tone="brass">Featured</Chip> : null}
                  {p.modelUrl ? <Chip tone="terra">3D model</Chip> : null}
                  <Chip tone={p.published ? "green" : "neutral"}>
                    {p.published ? "Published" : "Draft"}
                  </Chip>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {p.modelUrl ? (
                  <button
                    type="button"
                    onClick={() => setPreview(p.modelUrl ?? null)}
                    className={smallBtn}
                    aria-label={`Preview ${p.title} in 3D`}
                  >
                    <IconEye className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => openEditor(p)}
                  className={smallBtn}
                >
                  <IconEdit className="h-3.5 w-3.5" /> Edit
                </button>
                <ConfirmButton
                  busy={busyId === p.id}
                  onConfirm={() => remove(p)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {preview ? (
          <ModelPreview
            url={preview}
            title={draft?.title || "Project model"}
            onClose={() => setPreview(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}