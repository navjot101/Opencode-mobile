"use client";

// Studio console shell — top bar, tab navigation, data context, toasts.

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type {
  Booking,
  ContactMessage,
  CustomPage,
  Db,
  Post,
  Project,
  Settings,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  AdminContext,
  type MutateMethod,
  type NotifyKind,
  type StudioTab,
} from "./AdminContext";
import Overview from "./Overview";
import Bookings from "./Bookings";
import Projects from "./Projects";
import Pages from "./Pages";
import Journal from "./Journal";
import Messages from "./Messages";
import SettingsTab from "./Settings";
import { IconLogout } from "./icons";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "bookings", label: "Bookings" },
  { id: "projects", label: "Projects" },
  { id: "pages", label: "Pages" },
  { id: "journal", label: "Journal" },
  { id: "messages", label: "Messages" },
  { id: "settings", label: "Settings" },
] as const;

type TabId = StudioTab;

interface Toast {
  id: number;
  message: string;
  kind: NotifyKind;
}

export default function Dashboard({ initialDb }: { initialDb: Db }) {
  const router = useRouter();
  const [db, setDb] = useState<Db>(initialDb);
  const [tab, setTab] = useState<TabId>("overview");
  const [toast, setToast] = useState<Toast | null>(null);

  // Keep the console in its ivory/ink palette regardless of site blueprint mode.
  useEffect(() => {
    document.documentElement.classList.remove("blueprint");
  }, []);

  const notify = useCallback((message: string, kind: NotifyKind = "success") => {
    setToast({ id: Date.now(), message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const request = useCallback(
    async <T,>(path: string, method: MutateMethod, body?: unknown): Promise<T> => {
      const res = await fetch(path, {
        method,
        headers:
          body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (res.status === 401) {
        router.refresh(); // session expired → back to login
        throw new Error("Session expired — please log in again");
      }
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data && typeof data === "object" && "error" in data
            ? String((data as { error: unknown }).error)
            : "Something went wrong";
        throw new Error(message);
      }
      return data as T;
    },
    [router]
  );

  const refresh = useCallback(async () => {
    const [bookings, projects, posts, pages, messages, settings] =
      await Promise.all([
        request<Booking[]>("/api/admin/bookings", "GET"),
        request<Project[]>("/api/admin/projects", "GET"),
        request<Post[]>("/api/admin/posts", "GET"),
        request<CustomPage[]>("/api/admin/pages", "GET"),
        request<ContactMessage[]>("/api/admin/messages", "GET"),
        request<Settings>("/api/admin/settings", "GET"),
      ]);
    setDb({ bookings, projects, posts, pages, messages, settings });
  }, [request]);

  const mutate = useCallback(
    async (
      path: string,
      method: MutateMethod,
      body: unknown,
      successMessage: string
    ): Promise<boolean> => {
      try {
        await request(path, method, body);
        await refresh();
        notify(successMessage);
        return true;
      } catch (e) {
        notify(e instanceof Error ? e.message : "Something went wrong", "error");
        return false;
      }
    },
    [request, refresh, notify]
  );

  const ctx = useMemo(
    () => ({ db, refresh, request, mutate, notify }),
    [db, refresh, request, mutate, notify]
  );

  const pendingCount = db.bookings.filter((b) => b.status === "pending").length;
  const unreadCount = db.messages.filter((m) => !m.read).length;
  const badge: Partial<Record<TabId, number>> = {
    bookings: pendingCount,
    messages: unreadCount,
  };

  async function logout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // cookie clear is best-effort; refresh regardless
    }
    router.refresh();
  }

  function renderTab() {
    switch (tab) {
      case "overview":
        return <Overview onNavigate={setTab} />;
      case "bookings":
        return <Bookings />;
      case "projects":
        return <Projects />;
      case "pages":
        return <Pages />;
      case "journal":
        return <Journal />;
      case "messages":
        return <Messages />;
      case "settings":
        return <SettingsTab />;
    }
  }

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-screen bg-ivory">
        {/* ── Console top bar ─────────────────────────────────────── */}
        <header className="sticky top-0 z-[110] bg-ink text-ivory">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center border border-ivory/30 font-display text-base">
                NK
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] uppercase tracking-widest2">
                  Studio Console
                </p>
                <p className="hidden truncate text-[10px] text-ivory/50 sm:block">
                  {db.settings.studioName}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="border border-ivory/25 px-3 py-2 text-[10px] uppercase tracking-widest2 transition-colors hover:border-brass hover:text-brass"
              >
                View site ↗
              </a>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 border border-ivory/25 px-3 py-2 text-[10px] uppercase tracking-widest2 transition-colors hover:border-terra hover:text-terra"
              >
                <IconLogout className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] lg:flex">
          {/* ── Desktop sidebar ───────────────────────────────────── */}
          <aside className="hidden w-56 shrink-0 border-r border-ink/10 px-4 py-8 lg:block">
            <nav className="sticky top-24 space-y-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex w-full items-center justify-between px-3 py-2.5 text-left text-[11px] uppercase tracking-widest2 transition-colors",
                    tab === t.id
                      ? "bg-ink text-ivory"
                      : "text-ink-mute hover:bg-ink/5 hover:text-ink"
                  )}
                >
                  {t.label}
                  {badge[t.id] ? (
                    <span
                      className={cn(
                        "grid h-5 min-w-5 place-items-center px-1 text-[9px]",
                        tab === t.id
                          ? "bg-terra text-ivory"
                          : "bg-terra/15 text-terra"
                      )}
                    >
                      {badge[t.id]}
                    </span>
                  ) : null}
                </button>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 flex-1">
            {/* ── Mobile tab bar (horizontally scrollable) ────────── */}
            <nav className="studio-tabbar sticky top-[57px] z-[100] overflow-x-auto border-b border-ink/10 bg-ivory/95 backdrop-blur-sm lg:hidden">
              <div className="flex gap-1 px-3 py-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 py-2 text-[10px] uppercase tracking-widest2 transition-colors",
                      tab === t.id
                        ? "border-ink bg-ink text-ivory"
                        : "border-ink/15 text-ink-mute"
                    )}
                  >
                    {t.label}
                    {badge[t.id] ? (
                      <span
                        className={cn(
                          "grid h-4 min-w-4 place-items-center px-0.5 text-[8px]",
                          tab === t.id
                            ? "bg-terra text-ivory"
                            : "bg-terra/15 text-terra"
                        )}
                      >
                        {badge[t.id]}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </nav>

            {/* ── Tab content ─────────────────────────────────────── */}
            <main className="px-4 py-6 md:px-8 md:py-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                >
                  {renderTab()}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        {/* ── Toast ───────────────────────────────────────────────── */}
        <AnimatePresence>
          {toast ? (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "fixed bottom-5 left-1/2 z-[160] w-[calc(100%-2.5rem)] max-w-md -translate-x-1/2 border px-5 py-3 text-center text-sm shadow-xl",
                toast.kind === "success"
                  ? "border-ink bg-ink text-ivory"
                  : "border-red-700 bg-red-700 text-ivory"
              )}
              role="status"
            >
              {toast.message}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </AdminContext.Provider>
  );
}