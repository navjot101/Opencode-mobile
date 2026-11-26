"use client";

// Data + mutation context shared by all console tabs.

import { createContext, useContext } from "react";
import type { Db } from "@/lib/types";

export type NotifyKind = "success" | "error";
export type MutateMethod = "GET" | "POST" | "PATCH" | "DELETE";

export type StudioTab =
  | "overview"
  | "bookings"
  | "projects"
  | "pages"
  | "journal"
  | "messages"
  | "settings";

export interface AdminCtx {
  db: Db;
  /** Refetch every collection from the admin APIs. */
  refresh: () => Promise<void>;
  /** Typed fetch against admin APIs; throws Error with server message. */
  request: <T = unknown>(
    path: string,
    method: MutateMethod,
    body?: unknown
  ) => Promise<T>;
  /** request + refresh + toast. Returns false on failure. */
  mutate: (
    path: string,
    method: MutateMethod,
    body: unknown,
    successMessage: string
  ) => Promise<boolean>;
  notify: (message: string, kind?: NotifyKind) => void;
}

export const AdminContext = createContext<AdminCtx | null>(null);

export function useAdmin(): AdminCtx {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside the studio console");
  return ctx;
}