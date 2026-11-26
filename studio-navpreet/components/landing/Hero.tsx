"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useRef, useState } from "react";
import { SplitLines } from "@/components/shared/Reveal";
import Magnetic from "@/components/shared/Magnetic";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-grid-faint bp-grid" />,
});

/** Isolated subscriber so scroll progress never re-renders the whole hero. */
function SceneLayer({ progress }: { progress: MotionValue<number> }) {
  const [p, setP] = useState(0);
  useMotionValueEvent(progress, "change", (v) => {
    setP((prev) => (Math.abs(prev - v) > 0.01 ? v : prev));
  });
  return (
    <HeroScene
      progress={p}
      className="h-full w-full opacity-50 md:opacity-90"
    />
  );
}

export default function Hero({ tagline }: { tagline: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const opacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden"
    >
      {/* 3D wireframe house — full-bleed behind type on mobile, right side on desktop */}
      <div
        className="absolute inset-0 -z-10 md:left-auto md:right-0 md:w-[58%]"
        aria-hidden
      >
        <SceneLayer progress={scrollYProgress} />
        {/* legibility wash over the scene (blueprint-aware) */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ivory via-ivory/40 to-transparent opacity-70 [html.blueprint_&]:hidden" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-blueprint via-blueprint/40 to-transparent [html.blueprint_&]:block" />
      </div>

      <motion.div
        style={reduced ? undefined : { y, opacity }}
        className="mx-auto w-full max-w-7xl px-6 pb-24 pt-36 md:px-10 md:pb-28"
      >
        <motion.p
          className="eyebrow mb-6"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.35 }}
        >
          Architecture Studio — Kharar, Punjab
        </motion.p>

        <h1 className="display-hero text-ink bp-ink">
          <SplitLines lines={["Navpreet"]} delay={0.45} />
          <SplitLines
            lines={["Kaur"]}
            delay={0.58}
            lineClassName="italic text-terra bp-accent"
          />
        </h1>

        <motion.p
          className="mt-8 max-w-md text-base leading-relaxed text-ink-mute bp-mute md:text-lg"
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          {tagline}
        </motion.p>

        <motion.div
          className="mt-10 flex flex-wrap items-center gap-4"
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <Magnetic>
            <Link href="/book" className="btn-primary" data-cursor="book">
              Book a consultation
              <span aria-hidden>→</span>
            </Link>
          </Magnetic>
          <Link href="/experience" className="btn-outline" data-cursor="walk">
            Walk a 3D model
          </Link>
        </motion.div>
      </motion.div>

      {/* scroll indicator */}
      <motion.div
        className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block"
        style={reduced ? undefined : { opacity }}
        aria-hidden
      >
        <motion.div
          className="flex flex-col items-center gap-3"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 0.8 }}
        >
          <span className="eyebrow text-ink-mute bp-mute">Scroll</span>
          <span className="relative block h-12 w-px overflow-hidden bg-ink/15">
            <motion.span
              className="absolute inset-x-0 top-0 h-1/2 bg-terra bp-accent"
              animate={reduced ? undefined : { y: ["-100%", "200%"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
        </motion.div>
      </motion.div>
    </section>
  );
}