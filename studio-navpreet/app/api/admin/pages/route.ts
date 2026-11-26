import { NextResponse } from "next/server";
import { getDb, updateDb, uid } from "@/lib/store";
import type { CustomPage, PageBlock } from "@/lib/types";
import { slugify } from "@/lib/utils";
import {
  badRequest,
  conflict,
  guard,
  notFound,
  readJson,
  requiredString,
  sanitizeBlocks,
  str,
} from "../_lib";

export const dynamic = "force-dynamic";

/** GET /api/admin/pages — all custom pages. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json(getDb().pages);
}

/** POST /api/admin/pages — create. Slug unique; blocks loosely validated. */
export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");

  const title = requiredString(body.title);
  if (!title) return badRequest("Title is required");

  const slug = slugify(str(body.slug).trim() || title);
  if (!slug) return badRequest("Could not derive a slug");
  if (getDb().pages.some((p) => p.slug === slug)) {
    return conflict("Slug already in use");
  }

  const blocks =
    body.blocks === undefined ? [] : sanitizeBlocks(body.blocks);
  if (blocks === null) return badRequest("Invalid blocks");

  const page: CustomPage = {
    id: uid("pg-"),
    slug,
    title,
    blocks,
    published: body.published === true,
    createdAt: new Date().toISOString(),
  };

  updateDb((db) => {
    db.pages.push(page);
  });
  return NextResponse.json(page, { status: 201 });
}

/** PATCH /api/admin/pages — update by id (partial). */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing page id");

  if (body.slug !== undefined) {
    const slug = slugify(str(body.slug));
    if (slug && getDb().pages.some((p) => p.slug === slug && p.id !== id)) {
      return conflict("Slug already in use");
    }
  }

  let blocks: PageBlock[] | null | undefined = undefined;
  if (body.blocks !== undefined) {
    blocks = sanitizeBlocks(body.blocks);
    if (blocks === null) return badRequest("Invalid blocks");
  }

  const updated = updateDb((db) => {
    const page = db.pages.find((p) => p.id === id);
    if (!page) return null;

    if (body.title !== undefined) {
      const title = requiredString(body.title);
      if (title) page.title = title;
    }
    if (body.slug !== undefined) {
      const slug = slugify(str(body.slug));
      if (slug) page.slug = slug;
    }
    if (blocks !== undefined && blocks !== null) page.blocks = blocks;
    if (typeof body.published === "boolean") page.published = body.published;
    return page;
  });

  if (!updated) return notFound("Page not found");
  return NextResponse.json(updated);
}

/** DELETE /api/admin/pages — { id }. */
export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing page id");

  const removed = updateDb((db) => {
    const before = db.pages.length;
    db.pages = db.pages.filter((p) => p.id !== id);
    return db.pages.length < before;
  });
  if (!removed) return notFound("Page not found");
  return NextResponse.json({ ok: true });
}