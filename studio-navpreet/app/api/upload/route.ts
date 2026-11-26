import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { isAdmin } from "@/lib/auth";
import { uid } from "@/lib/store";

export const dynamic = "force-dynamic";

const MODEL_EXTS = new Set([".glb", ".gltf"]);
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const MODEL_MAX = 25 * 1024 * 1024; // 25 MB
const IMAGE_MAX = 8 * 1024 * 1024; // 8 MB

/**
 * POST /api/upload — admin-only multipart upload, field "file".
 * Accepts .glb/.gltf (≤25MB) and jpg/png/webp/avif (≤8MB).
 * Filenames are regenerated server-side; the client name is never used.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data" },
      { status: 400 }
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file field" }, { status: 400 });
  }

  // Sanitize: derive only a whitelisted extension from the client name.
  const ext = path.extname(file.name).toLowerCase();
  const isModel = MODEL_EXTS.has(ext);
  const isImage = IMAGE_EXTS.has(ext);
  if (!isModel && !isImage) {
    return NextResponse.json(
      { error: "Unsupported type. Upload .glb/.gltf or jpg/png/webp/avif." },
      { status: 400 }
    );
  }

  const max = isModel ? MODEL_MAX : IMAGE_MAX;
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > max) {
    return NextResponse.json(
      { error: `File too large — max ${isModel ? 25 : 8}MB.` },
      { status: 400 }
    );
  }

  const name = `${uid("up-")}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  } catch {
    return NextResponse.json(
      { error: "Could not save file" },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: `/uploads/${name}` });
}