import { NextResponse } from "next/server";
import { getDb, updateDb, uid } from "@/lib/store";
import type { Post } from "@/lib/types";
import { slugify } from "@/lib/utils";
import {
  badRequest,
  conflict,
  guard,
  notFound,
  readJson,
  requiredString,
  str,
  strArray,
} from "../_lib";

export const dynamic = "force-dynamic";

/** GET /api/admin/posts — all posts, newest first. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const posts = [...getDb().posts].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return NextResponse.json(posts);
}

/** POST /api/admin/posts — create. Slug must be unique (auto from title). */
export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");

  const title = requiredString(body.title);
  if (!title) return badRequest("Title is required");

  const slug = slugify(str(body.slug).trim() || title);
  if (!slug) return badRequest("Could not derive a slug");
  if (getDb().posts.some((p) => p.slug === slug)) {
    return conflict("Slug already in use");
  }

  const post: Post = {
    id: uid("po-"),
    slug,
    title,
    excerpt: str(body.excerpt),
    body: strArray(body.body),
    cover: str(body.cover),
    tags: strArray(body.tags),
    published: body.published === true,
    createdAt: new Date().toISOString(),
  };

  updateDb((db) => {
    db.posts.push(post);
  });
  return NextResponse.json(post, { status: 201 });
}

/** PATCH /api/admin/posts — update by id (partial). */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing post id");

  if (body.slug !== undefined) {
    const slug = slugify(str(body.slug));
    if (slug && getDb().posts.some((p) => p.slug === slug && p.id !== id)) {
      return conflict("Slug already in use");
    }
  }

  const updated = updateDb((db) => {
    const post = db.posts.find((p) => p.id === id);
    if (!post) return null;

    if (body.title !== undefined) {
      const title = requiredString(body.title);
      if (title) post.title = title;
    }
    if (body.slug !== undefined) {
      const slug = slugify(str(body.slug));
      if (slug) post.slug = slug;
    }
    if (typeof body.excerpt === "string") post.excerpt = body.excerpt;
    if (Array.isArray(body.body)) post.body = strArray(body.body);
    if (typeof body.cover === "string") post.cover = body.cover;
    if (Array.isArray(body.tags)) post.tags = strArray(body.tags);
    if (typeof body.published === "boolean") post.published = body.published;
    return post;
  });

  if (!updated) return notFound("Post not found");
  return NextResponse.json(updated);
}

/** DELETE /api/admin/posts — { id }. */
export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing post id");

  const removed = updateDb((db) => {
    const before = db.posts.length;
    db.posts = db.posts.filter((p) => p.id !== id);
    return db.posts.length < before;
  });
  if (!removed) return notFound("Post not found");
  return NextResponse.json({ ok: true });
}