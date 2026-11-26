"use client";

// Pages — custom page list + block editor with live preview.

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CustomPage, PageBlock } from "@/lib/types";
import { cn, slugify } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import PageBlocks from "./PageBlocks";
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
} from "./ui";
import {
  IconCta,
  IconCube,
  IconDown,
  IconEdit,
  IconExternal,
  IconEye,
  IconGallery,
  IconHero,
  IconImage,
  IconPlus,
  IconQuote,
  IconText,
  IconTrash,
  IconUp,
  IconX,
} from "./icons";

type BlockType = PageBlock["type"];

const BLOCK_META: Record<
  BlockType,
  { label: string; icon: ReactNode }
> = {
  hero: { label: "Hero", icon: <IconHero className="h-4 w-4" /> },
  text: { label: "Text", icon: <IconText className="h-4 w-4" /> },
  image: { label: "Image", icon: <IconImage className="h-4 w-4" /> },
  gallery: { label: "Gallery", icon: <IconGallery className="h-4 w-4" /> },
  model: { label: "3D Model", icon: <IconCube className="h-4 w-4" /> },
  quote: { label: "Quote", icon: <IconQuote className="h-4 w-4" /> },
  cta: { label: "Button", icon: <IconCta className="h-4 w-4" /> },
};

const BLOCK_ORDER: BlockType[] = [
  "hero",
  "text",
  "image",
  "gallery",
  "model",
  "quote",
  "cta",
];

function newBlock(type: BlockType): PageBlock {
  switch (type) {
    case "hero":
      return { type: "hero", title: "A new page", subtitle: "" };
    case "text":
      return { type: "text", heading: "", body: "" };
    case "image":
      return { type: "image", src: "", caption: "" };
    case "gallery":
      return { type: "gallery", images: [] };
    case "model":
      return { type: "model", url: "", caption: "" };
    case "quote":
      return { type: "quote", text: "", author: "" };
    case "cta":
      return { type: "cta", label: "Book a consultation", href: "/book" };
  }
}

interface Draft {
  id?: string;
  title: string;
  slug: string;
  published: boolean;
  blocks: PageBlock[];
}

function draftFrom(p: CustomPage): Draft {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    published: p.published,
    blocks: p.blocks,
  };
}

const EMPTY: Draft = {
  title: "",
  slug: "",
  published: false,
  blocks: [],
};

export default function Pages() {
  const { db, request, refresh, mutate, notify } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewModel, setPreviewModel] = useState<string | null>(null);
  const slugTouched = useRef(false);
  const original = useRef<string>("");

  function openEditor(p?: CustomPage) {
    const d = p ? draftFrom(p) : { ...EMPTY, blocks: [] };
    slugTouched.current = Boolean(p);
    original.current = JSON.stringify(d);
    setDraft(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function onTitle(title: string) {
    setDraft((d) => {
      if (!d) return d;
      return {
        ...d,
        title,
        slug: slugTouched.current ? d.slug : slugify(title),
      };
    });
  }

  function setBlocks(fn: (blocks: PageBlock[]) => PageBlock[]) {
    setDraft((d) => (d ? { ...d, blocks: fn(d.blocks) } : d));
  }

  function patchBlock(i: number, patch: Record<string, unknown>) {
    setBlocks((bs) =>
      bs.map((b, j) => (j === i ? ({ ...b, ...patch } as PageBlock) : b))
    );
  }

  function move(i: number, dir: -1 | 1) {
    setBlocks((bs) => {
      const j = i + dir;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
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
      published: draft.published,
      blocks: draft.blocks,
    };
    try {
      if (draft.id) {
        await request("/api/admin/pages", "PATCH", { id: draft.id, ...payload });
        await refresh();
        notify("Page saved");
        original.current = JSON.stringify(draft);
      } else {
        const created = await request<CustomPage>(
          "/api/admin/pages",
          "POST",
          payload
        );
        await refresh();
        notify("Page created");
        const d = draftFrom(created);
        original.current = JSON.stringify(d);
        slugTouched.current = true;
        setDraft(d);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save page", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: CustomPage) {
    setBusyId(p.id);
    const ok = await mutate(
      "/api/admin/pages",
      "DELETE",
      { id: p.id },
      "Page deleted"
    );
    if (ok && draft?.id === p.id) setDraft(null);
    setBusyId(null);
  }

  // ── Per-block inline forms ──────────────────────────────────────────────

  function blockForm(block: PageBlock, i: number): ReactNode {
    switch (block.type) {
      case "hero":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input
                className={inputCls}
                value={block.title}
                onChange={(e) => patchBlock(i, { title: e.target.value })}
              />
            </Field>
            <Field label="Subtitle / eyebrow">
              <input
                className={inputCls}
                value={block.subtitle ?? ""}
                onChange={(e) => patchBlock(i, { subtitle: e.target.value })}
              />
            </Field>
            <Field label="Image URL (optional)">
              <input
                className={inputCls}
                value={block.image ?? ""}
                onChange={(e) => patchBlock(i, { image: e.target.value })}
              />
            </Field>
            <div className="flex items-end">
              <UploadZone
                kind="image"
                compact
                label="Upload image"
                onUploaded={(url) => patchBlock(i, { image: url })}
              />
            </div>
          </div>
        );
      case "text":
        return (
          <div className="space-y-3">
            <Field label="Heading (optional)">
              <input
                className={inputCls}
                value={block.heading ?? ""}
                onChange={(e) => patchBlock(i, { heading: e.target.value })}
              />
            </Field>
            <Field label="Body" hint="Separate paragraphs with a blank line.">
              <textarea
                className={cn(inputCls, "min-h-28 resize-y")}
                value={block.body}
                onChange={(e) => patchBlock(i, { body: e.target.value })}
              />
            </Field>
          </div>
        );
      case "image":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Image URL">
              <input
                className={inputCls}
                value={block.src}
                onChange={(e) => patchBlock(i, { src: e.target.value })}
              />
            </Field>
            <div className="flex items-end">
              <UploadZone
                kind="image"
                compact
                label="Upload image"
                onUploaded={(url) => patchBlock(i, { src: url })}
              />
            </div>
            <Field label="Caption (optional)" className="sm:col-span-2">
              <input
                className={inputCls}
                value={block.caption ?? ""}
                onChange={(e) => patchBlock(i, { caption: e.target.value })}
              />
            </Field>
          </div>
        );
      case "gallery":
        return (
          <div className="space-y-3">
            <Field label="Image URLs" hint="One URL per line.">
              <textarea
                className={cn(inputCls, "min-h-20 resize-y font-mono text-[12px]")}
                value={block.images.join("\n")}
                onChange={(e) =>
                  patchBlock(i, { images: splitLines(e.target.value) })
                }
              />
            </Field>
            <UploadZone
              kind="image"
              compact
              label="Upload & add to gallery"
              onUploaded={(url) =>
                setBlocks((bs) =>
                  bs.map((b, j) =>
                    j === i && b.type === "gallery"
                      ? { ...b, images: [...b.images, url] }
                      : b
                  )
                )
              }
            />
          </div>
        );
      case "model":
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Model URL (.glb)">
                <input
                  className={inputCls}
                  value={block.url}
                  onChange={(e) => patchBlock(i, { url: e.target.value })}
                />
              </Field>
              <Field label="Caption (optional)">
                <input
                  className={inputCls}
                  value={block.caption ?? ""}
                  onChange={(e) => patchBlock(i, { caption: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <UploadZone
                kind="model"
                compact
                label="Upload .glb"
                onUploaded={(url) => patchBlock(i, { url })}
              />
              <button
                type="button"
                disabled={!block.url.trim()}
                onClick={() => setPreviewModel(block.url.trim())}
                className={smallBtn}
              >
                <IconEye className="h-3.5 w-3.5" /> Preview in 3D
              </button>
            </div>
          </div>
        );
      case "quote":
        return (
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <Field label="Quote text">
              <textarea
                className={cn(inputCls, "min-h-20 resize-y")}
                value={block.text}
                onChange={(e) => patchBlock(i, { text: e.target.value })}
              />
            </Field>
            <Field label="Author (optional)">
              <input
                className={inputCls}
                value={block.author ?? ""}
                onChange={(e) => patchBlock(i, { author: e.target.value })}
              />
            </Field>
          </div>
        );
      case "cta":
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Button label">
              <input
                className={inputCls}
                value={block.label}
                onChange={(e) => patchBlock(i, { label: e.target.value })}
              />
            </Field>
            <Field label="Link (href)">
              <input
                className={inputCls}
                value={block.href}
                onChange={(e) => patchBlock(i, { href: e.target.value })}
                placeholder="/book"
              />
            </Field>
          </div>
        );
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Site builder</p>
          <h1 className="display-lg mt-1">Pages</h1>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="btn-primary !px-5 !py-2.5 !text-[11px]"
        >
          <IconPlus className="h-3.5 w-3.5" /> New page
        </button>
      </header>

      <AnimatePresence initial={false}>
        {draft ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="grid items-start gap-5 lg:grid-cols-2"
          >
            {/* ── Editor column ──────────────────────────────────── */}
            <div className="min-w-0 space-y-4">
              <Panel
                eyebrow={draft.id ? "Editing page" : "New page"}
                title={draft.title || "Untitled page"}
                actions={
                  <>
                    {dirty ? <Chip tone="terra">Unsaved</Chip> : null}
                    <button
                      type="button"
                      onClick={() => setDraft(null)}
                      className={smallBtn}
                    >
                      <IconX className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={save}
                      disabled={saving}
                      className="btn-primary !px-4 !py-2 !text-[10px]"
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </>
                }
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Title">
                    <input
                      className={inputCls}
                      value={draft.title}
                      onChange={(e) => onTitle(e.target.value)}
                      placeholder="Our Philosophy"
                    />
                  </Field>
                  <Field label="Slug" hint={`Live at /p/${draft.slug || "…"}`}>
                    <input
                      className={inputCls}
                      value={draft.slug}
                      onChange={(e) => {
                        slugTouched.current = true;
                        setDraft((d) =>
                          d ? { ...d, slug: e.target.value } : d
                        );
                      }}
                    />
                  </Field>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <Toggle
                    checked={draft.published}
                    onChange={(v) =>
                      setDraft((d) => (d ? { ...d, published: v } : d))
                    }
                    label="Published"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPreview((s) => !s)}
                    className={cn(smallBtn, "lg:hidden")}
                  >
                    <IconEye className="h-3.5 w-3.5" />
                    {showPreview ? "Hide preview" : "Show preview"}
                  </button>
                </div>
              </Panel>

              {/* blocks */}
              {draft.blocks.length === 0 ? (
                <EmptyState
                  title="No blocks yet"
                  hint="Add your first block below — hero, text, gallery, 3D model…"
                />
              ) : (
                <ul className="space-y-3">
                  {draft.blocks.map((block, i) => (
                    <li
                      key={i}
                      className="border border-ink/15 bg-white/40"
                    >
                      <header className="flex items-center justify-between gap-2 border-b border-ink/10 px-3 py-2">
                        <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest2 text-ink-mute">
                          <span className="text-terra">
                            {BLOCK_META[block.type].icon}
                          </span>
                          {BLOCK_META[block.type].label}
                          <span className="text-ink-mute/50">#{i + 1}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Move block up"
                            disabled={i === 0}
                            onClick={() => move(i, -1)}
                            className="grid h-7 w-7 place-items-center border border-ink/20 transition-colors hover:border-terra hover:text-terra disabled:opacity-30"
                          >
                            <IconUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move block down"
                            disabled={i === draft.blocks.length - 1}
                            onClick={() => move(i, 1)}
                            className="grid h-7 w-7 place-items-center border border-ink/20 transition-colors hover:border-terra hover:text-terra disabled:opacity-30"
                          >
                            <IconDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete block"
                            onClick={() =>
                              setBlocks((bs) => bs.filter((_, j) => j !== i))
                            }
                            className="grid h-7 w-7 place-items-center border border-ink/20 transition-colors hover:border-red-600 hover:text-red-700"
                          >
                            <IconTrash className="h-3 w-3" />
                          </button>
                        </span>
                      </header>
                      <div className="p-3">{blockForm(block, i)}</div>
                    </li>
                  ))}
                </ul>
              )}

              {/* add block picker */}
              <div className="border border-dashed border-ink/25 p-3">
                <p className="mb-2 text-[10px] uppercase tracking-widest2 text-ink-mute">
                  Add block
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BLOCK_ORDER.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setBlocks((bs) => [...bs, newBlock(t)])
                      }
                      className={smallBtn}
                    >
                      {BLOCK_META[t].icon}
                      {BLOCK_META[t].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Preview column ─────────────────────────────────── */}
            <div
              className={cn(
                "min-w-0 lg:sticky lg:top-24 lg:block",
                showPreview ? "block" : "hidden"
              )}
            >
              <div className="border border-ink/15 bg-ivory">
                <header className="flex items-center justify-between border-b border-ink/10 px-4 py-2.5">
                  <p className="text-[10px] uppercase tracking-widest2 text-ink-mute">
                    Live preview · /p/{draft.slug || "…"}
                  </p>
                  <Chip tone={draft.published ? "green" : "neutral"}>
                    {draft.published ? "Public" : "Draft"}
                  </Chip>
                </header>
                <div className="max-h-[72vh] overflow-y-auto p-5 md:p-8">
                  {draft.blocks.length === 0 ? (
                    <p className="py-16 text-center text-sm text-ink-mute">
                      Blocks will appear here as you build.
                    </p>
                  ) : (
                    <PageBlocks blocks={draft.blocks} />
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ── Page list ──────────────────────────────────────────────── */}
      {db.pages.length === 0 ? (
        <EmptyState
          title="No custom pages"
          hint="Build pages like “Our Philosophy” from blocks — they publish at /p/slug."
        />
      ) : (
        <ul className="space-y-3">
          {db.pages.map((p) => (
            <li
              key={p.id}
              className={cn(
                "flex flex-wrap items-center gap-4 border border-ink/15 bg-white/40 px-4 py-3.5",
                draft?.id === p.id && "border-terra/60"
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.title}</p>
                <p className="mt-0.5 text-[11px] text-ink-mute">
                  /p/{p.slug} · {p.blocks.length} block
                  {p.blocks.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Chip tone={p.published ? "green" : "neutral"}>
                  {p.published ? "Published" : "Draft"}
                </Chip>
                {p.published ? (
                  <a
                    href={`/p/${p.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={smallBtn}
                    aria-label={`View ${p.title} live`}
                  >
                    <IconExternal className="h-3.5 w-3.5" />
                  </a>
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
        {previewModel ? (
          <ModelPreview
            url={previewModel}
            title={draft?.title || "Page model"}
            onClose={() => setPreviewModel(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}