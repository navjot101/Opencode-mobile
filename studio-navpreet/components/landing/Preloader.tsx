"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useState } from "react";

const SESSION_KEY = "nk-preloader-seen";

type Phase = "pending" | "play" | "exit" | "gone";

/**
 * Blueprint-sketch "NK" monogram preloader.
 * - Renders nothing on the server / first paint, so page content (and LCP)
 *   is never blocked — the overlay only appears after mount on first visit.
 * - Skipped entirely on repeat visits (sessionStorage) and reduced motion.
 * - Total on-screen time ≈ 1.2s, then a clip-path curtain lift.
 */
export default function Preloader() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("pending");

  useLayoutEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* private mode — treat as first visit */
    }
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (seen || prefersReduced) {
      setPhase("gone");
      return;
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    setPhase("play");
    const t = window.setTimeout(() => setPhase("exit"), 1050);
    return () => window.clearTimeout(t);
  }, []);

  if (phase === "pending" || phase === "gone" || reduced) return null;

  return (
    <motion.div
      aria-hidden
      className="fixed inset-0 z-[90] grid place-items-center bg-ivory bp-surface bp-grid"
      initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
      animate={
        phase === "exit"
          ? { clipPath: "inset(0% 0% 100% 0%)" }
          : { clipPath: "inset(0% 0% 0% 0%)" }
      }
      transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => {
        if (phase === "exit") setPhase("gone");
      }}
    >
      <div className="flex flex-col items-center gap-5">
        <svg
          viewBox="0 0 120 80"
          className="h-20 w-32 text-ink bp-ink md:h-24 md:w-40"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="square"
        >
          {/* N */}
          <motion.path
            d="M20 64 V16 L52 64 V16"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: "easeInOut" }}
          />
          {/* K stem */}
          <motion.path
            d="M72 16 V64"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, delay: 0.35, ease: "easeInOut" }}
          />
          {/* K arms */}
          <motion.path
            d="M102 16 L72 42 L104 64"
            className="text-terra bp-accent"
            stroke="currentColor"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.55, ease: "easeInOut" }}
          />
        </svg>
        <motion.p
          className="eyebrow"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          Studio Navpreet Kaur
        </motion.p>
      </div>
    </motion.div>
  );
}