"use client";

// Journal — post CRUD with paragraph body, tags and publish toggle.

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Post } from "@/lib/types";
import { cn, formatDate, slugify } from "@/lib/utils";
import { useAdmin } from "./AdminContext";
import UploadZone from "./UploadZone";
import {
  Chip,
  ConfirmButton,
  EmptyState,
  Field,
  Panel,
  Toggle,
  inputCls,
  smallBtn,
  splitList,
  splitParagraphs,
} from "./ui";
import { IconEdit, IconExternal, IconPlus, IconX } from "./icons";

interface Draft {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover: string;
  tags: string;
  published: boolean;
}

function draftFrom(p: Post): Draft {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    body: p.body.join("\n\n"),
    cover: p.cover,
    tags: p.tags.join(", "),
    published: p.published,
  };
}

const EMPTY: Draft = {
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  cover: "",
  tags: "",
  published: false,
};

export default function Journal() {
  const { db, request, refresh, mutate, notify } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const slugTouched = useRef(false);
  const original = useRef<string>("");

  function openEditor(p?: Post) {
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
      return {
        ...d,
        title,
        slug: slugTouched.current ? d.slug : slugify(title),
      };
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
      excerpt: draft.excerpt,
      body: splitParagraphs(draft.body),
      cover: draft.cover,
      tags: splitList(draft.tags),
      published: draft.published,
    };
    try {
      if (draft.id) {
        await request("/api/admin/posts", "PATCH", { id: draft.id, ...payload });
        await refresh();
        notify("Post saved");
        original.current = JSON.stringify(draft);
      } else {
        const created = await request<Post>("/api/admin/posts", "POST", payload);
        await refresh();
        notify("Post created");
        const d = draftFrom(created);
        original.current = JSON.stringify(d);
        slugTouched.current = true;
        setDraft(d);
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save post", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: Post) {
    setBusyId(p.id);
    const ok = await mutate(
      "/api/admin/posts",
      "DELETE",
      { id: p.id },
      "Post deleted"
    );
    if (ok && draft?.id === p.id) setDraft(null);
    setBusyId(null);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Writing</p>
          <h1 className="display-lg mt-1">Journal</h1>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="btn-primary !px-5 !py-2.5 !text-[11px]"
        >
          <IconPlus className="h-3.5 w-3.5" /> New post
        </button>
      </header>

      <AnimatePresence initial={false}>
        {draft ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel
              eyebrow={draft.id ? "Editing post" : "New post"}
              title={draft.title || "Untitled post"}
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
                    {saving ? "Saving…" : "Save post"}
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
                    placeholder="Why Punjab needs courtyards again"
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
                  />
                </Field>
                <Field label="Excerpt" className="md:col-span-2">
                  <textarea
                    className={cn(inputCls, "min-h-16 resize-y")}
                    value={draft.excerpt}
                    onChange={(e) => set("excerpt", e.target.value)}
                    placeholder="Short teaser shown on the journal listing."
                  />
                </Field>
                <Field
                  label="Body paragraphs"
                  hint="Separate paragraphs with a blank line."
                  className="md:col-span-2"
                >
                  <textarea
                    className={cn(inputCls, "min-h-48 resize-y")}
                    value={draft.body}
                    onChange={(e) => set("body", e.target.value)}
                  />
                </Field>
                <Field label="Cover image URL">
                  <input
                    className={inputCls}
                    value={draft.cover}
                    onChange={(e) => set("cover", e.target.value)}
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
                  label="Tags"
                  hint="Comma-separated, e.g. courtyards, punjab, climate"
                  className="md:col-span-2"
                >
                  <input
                    className={inputCls}
                    value={draft.tags}
                    onChange={(e) => set("tags", e.target.value)}
                  />
                </Field>
              </div>
              <div className="mt-5 border-t border-ink/10 pt-4">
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

      {db.posts.length === 0 ? (
        <EmptyState
          title="No journal posts"
          hint="Share thinking on design, material and place — posts publish to /journal."
        />
      ) : (
        <ul className="space-y-3">
          {db.posts.map((p) => (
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
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-ink-mute">
                  /journal/{p.slug} · {formatDate(p.createdAt)}
                </p>
                {p.tags.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {p.tags.slice(0, 4).map((t) => (
                      <Chip key={t}>{t}</Chip>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Chip tone={p.published ? "green" : "neutral"}>
                  {p.published ? "Published" : "Draft"}
                </Chip>
                {p.published ? (
                  <a
                    href={`/journal/${p.slug}`}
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
    </div>
  );
}