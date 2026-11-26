import { NextResponse } from "next/server";
import { getDb, updateDb } from "@/lib/store";
import { badRequest, guard, notFound, readJson, str } from "../_lib";

export const dynamic = "force-dynamic";

/** GET /api/admin/messages — inbox, newest first. */
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const messages = [...getDb().messages].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return NextResponse.json(messages);
}

/** PATCH /api/admin/messages — { id, read }. */
export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing message id");
  if (typeof body.read !== "boolean") return badRequest("read must be boolean");
  const read = body.read;

  const updated = updateDb((db) => {
    const message = db.messages.find((m) => m.id === id);
    if (!message) return null;
    message.read = read;
    return message;
  });
  if (!updated) return notFound("Message not found");
  return NextResponse.json(updated);
}

/** DELETE /api/admin/messages — { id }. */
export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return badRequest("Invalid JSON body");
  const id = str(body.id);
  if (!id) return badRequest("Missing message id");

  const removed = updateDb((db) => {
    const before = db.messages.length;
    db.messages = db.messages.filter((m) => m.id !== id);
    return db.messages.length < before;
  });
  if (!removed) return notFound("Message not found");
  return NextResponse.json({ ok: true });
}