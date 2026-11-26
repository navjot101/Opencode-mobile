"use client";

// Studio login — editorial card on a blueprint grid.

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { inputCls } from "./ui";

export default function Login() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      const message =
        data && typeof data === "object" && "error" in data
          ? String((data as { error: unknown }).error)
          : "Incorrect password";
      setError(message);
      setShake((s) => s + 1);
    } catch {
      setError("Network error — please try again");
      setShake((s) => s + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-blueprint-deep px-5 py-16">
      {/* blueprint grid */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(127,168,224,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(127,168,224,0.10) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25"
        style={{
          background:
            "radial-gradient(circle, rgba(61,108,176,0.55) 0%, transparent 65%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <motion.div
          animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.45 }}
          className="border border-blueprint-line/40 bg-ivory p-8 shadow-2xl shadow-black/40 md:p-10"
        >
          <div className="mb-8 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center border border-ink/30 font-display text-lg">
              NK
            </span>
            <div>
              <p className="eyebrow">Studio Navpreet Kaur</p>
              <p className="text-[10px] uppercase tracking-widest2 text-ink-mute">
                Kharar · Punjab
              </p>
            </div>
          </div>

          <h1 className="display-lg">Studio Login</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-mute">
            Enter the studio password to manage bookings, projects, pages and
            site content.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[10px] uppercase tracking-widest2 text-ink-mute">
                Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                placeholder="••••••••••"
                className={inputCls}
              />
            </label>

            {error ? (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[12px] text-red-700"
                role="alert"
              >
                {error}
              </motion.p>
            ) : null}

            <button
              type="submit"
              disabled={busy || !password}
              className="btn-primary w-full justify-center disabled:opacity-50"
            >
              {busy ? "Checking…" : "Enter Studio"}
            </button>
          </form>

          <div className="hairline mt-8 pt-4">
            <p className="text-[10px] uppercase tracking-widest2 text-ink-mute/70">
              Private console · authorised access only
            </p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}