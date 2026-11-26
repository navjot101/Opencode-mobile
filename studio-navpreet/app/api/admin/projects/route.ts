import { NextResponse } from "next/server";
import { getDb, updateDb, uid } from "@/lib/store";
import type { Project } from "@/lib/types";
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

const CATEGORIES: Project["category"][] = [
  "Residential",
  "Interiors",
  "Commercial",
  "Concept",
];

function parseCategory(v: unknown): Project["category"] | null {
  return CATEGORIES.includes(v as Project["category"])
    ? (v as Project["category"])
    : null;
}

/** GET /api/admin/projects — all projects. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json(getDb().projects);
}

/** POST /api/admin/projects — create. Slug must be unique (auto from title). */
export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");

  const title = requiredString(body.title);
  if (!title) return badRequest("Title is required");

  const slug = slugify(str(body.slug).trim() || title);
  if (!slug) return badRequest("Could not derive a slug");
  if (getDb().projects.some((p) => p.slug === slug)) {
    return conflict("Slug already in use");
  }

  const category = parseCategory(body.category) ?? "Residential";

  const project: Project = {
    id: uid("pr-"),
    slug,
    title,
    category,
    location: str(body.location),
    year: str(body.year),
    area: str(body.area),
    summary: str(body.summary),
    description: strArray(body.description),
    cover: str(body.cover),
    gallery: strArray(body.gallery),
    modelUrl: str(body.modelUrl).trim() || undefined,
    featured: body.featured === true,
    published: body.published === true,
  };

  updateDb((db) => {
    db.projects.push(project);
  });
  return NextResponse.json(project, { status: 201 });
}

/** PATCH /api/admin/projects — update by id (partial). */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing project id");

  if (body.slug !== undefined) {
    const slug = slugify(str(body.slug));
    if (slug && getDb().projects.some((p) => p.slug === slug && p.id !== id)) {
      return conflict("Slug already in use");
    }
  }
  if (body.category !== undefined && parseCategory(body.category) === null) {
    return badRequest("Invalid category");
  }

  const updated = updateDb((db) => {
    const project = db.projects.find((p) => p.id === id);
    if (!project) return null;

    if (body.title !== undefined) {
      const title = requiredString(body.title);
      if (title) project.title = title;
    }
    if (body.slug !== undefined) {
      const slug = slugify(str(body.slug));
      if (slug) project.slug = slug;
    }
    if (body.category !== undefined) {
      const category = parseCategory(body.category);
      if (category) project.category = category;
    }
    if (typeof body.location === "string") project.location = body.location;
    if (typeof body.year === "string") project.year = body.year;
    if (typeof body.area === "string") project.area = body.area;
    if (typeof body.summary === "string") project.summary = body.summary;
    if (Array.isArray(body.description))
      project.description = strArray(body.description);
    if (typeof body.cover === "string") project.cover = body.cover;
    if (Array.isArray(body.gallery)) project.gallery = strArray(body.gallery);
    if (typeof body.modelUrl === "string")
      project.modelUrl = body.modelUrl.trim() || undefined;
    if (typeof body.featured === "boolean") project.featured = body.featured;
    if (typeof body.published === "boolean") project.published = body.published;
    return project;
  });

  if (!updated) return notFound("Project not found");
  return NextResponse.json(updated);
}

/** DELETE /api/admin/projects — { id }. */
export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing project id");

  const removed = updateDb((db) => {
    const before = db.projects.length;
    db.projects = db.projects.filter((p) => p.id !== id);
    return db.projects.length < before;
  });
  if (!removed) return notFound("Project not found");
  return NextResponse.json({ ok: true });
}