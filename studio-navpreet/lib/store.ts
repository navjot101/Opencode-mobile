import { Db } from "./types";
import { seedDb } from "./seed";

// Lightweight file-backed JSON store. Zero native deps, instant setup.
// NOTE: for production on serverless hosts, swap to Postgres/Turso —
// the API surface below stays identical.

import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

let cache: Db | null = null;

function load(): Db {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    cache = JSON.parse(raw) as Db;
    // merge in any new seed keys added by code updates
    const seed = seedDb();
    cache.settings = { ...seed.settings, ...cache.settings };
    return cache;
  } catch {
    cache = seedDb();
    persist();
    return cache;
  }
}

function persist() {
  if (!cache) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2));
}

export function getDb(): Db {
  return load();
}

/** Mutate the db inside fn, then persist. Return fn's result. */
export function updateDb<T>(fn: (db: Db) => T): T {
  const db = load();
  const result = fn(db);
  persist();
  return result;
}

export function uid(prefix = ""): string {
  return (
    prefix +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}

// ─── Booking helpers ──────────────────────────────────────────────────────────

export function takenSlots(date: string): string[] {
  return getDb()
    .bookings.filter((b) => b.date === date && b.status !== "cancelled")
    .map((b) => b.slot);
}

export function availableSlots(date: string): string[] {
  const { settings } = getDb();
  if (settings.blockedDates.includes(date)) return [];
  const taken = new Set(takenSlots(date));
  return settings.slotTimes.filter((s) => !taken.has(s));
}
