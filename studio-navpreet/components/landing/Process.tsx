"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { useRef } from "react";
import { Reveal, SplitLines } from "@/components/shared/Reveal";

const STEPS = [
  {
    title: "Listen",
    detail: "We sit with your family, your plot papers and your budget — before a single line is drawn.",
  },
  {
    title: "Sketch",
    detail: "Plans and 3D massing you can walk through, revised together until it feels like home.",
  },
  {
    title: "Detail",
    detail: "Working drawings, structure coordination and material schedules a contractor can trust.",
  },
  {
    title: "Build",
    detail: "Regular site visits — the person who sketched your home stands on your site.",
  },
  {
    title: "Handover",
    detail: "Snag lists closed, drawings archived, and a home ready for its first evening.",
  },
];

function StepMarker({ index }: { index: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brass bg-ivory font-body text-xs tracking-widest2 text-ink bp-surface bp-ink"
      initial={reduced ? false : { scale: 0.4, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {String(index + 1).padStart(2, "0")}
    </motion.span>
  );
}

export default function Process() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.75", "end 0.65"],
  });
  const fullyDrawn = useMotionValue(1);
  const draw = reduced ? fullyDrawn : scrollYProgress;

  return (
    <section
      ref={ref}
      className="bg-ivory-soft bp-surface py-24 md:py-36"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <Reveal>
          <p className="eyebrow mb-5">How we work</p>
        </Reveal>
        <h2 className="display-xl mb-20 text-ink bp-ink">
          <SplitLines lines={["From first call", "to first night."]} />
        </h2>

        {/* ── Desktop: horizontal drawn path with five stations ── */}
        <div className="relative hidden md:block">
          <svg
            aria-hidden
            className="absolute left-0 top-0 h-10 w-full overflow-visible"
            viewBox="0 0 1000 40"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M0 20 Q 125 0 250 20 T 500 20 T 750 20 T 1000 20"
              className="stroke-brass/25"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            <motion.path
              d="M0 20 Q 125 0 250 20 T 500 20 T 750 20 T 1000 20"
              className="stroke-brass"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              style={{ pathLength: draw }}
            />
          </svg>
          <div className="grid grid-cols-5 gap-8">
            {STEPS.map((step, i) => (
              <div key={step.title} className="flex flex-col items-start">
                <StepMarker index={i} />
                <Reveal delay={0.1 * i} className="mt-6">
                  <h3 className="font-display text-2xl font-light text-ink bp-ink">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-mute bp-mute">
                    {step.detail}
                  </p>
                </Reveal>
              </div>
            ))}
          </div>
        </div>

        {/* ── Mobile: vertical drawn line ── */}
        <div className="relative md:hidden">
          <div className="absolute bottom-5 left-5 top-5 w-px bg-brass/25" />
          <motion.div
            className="absolute bottom-5 left-5 top-5 w-px origin-top bg-brass"
            style={{ scaleY: draw }}
            aria-hidden
          />
          <ol className="space-y-12">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex items-start gap-6">
                <StepMarker index={i} />
                <Reveal delay={0.05 * i}>
                  <h3 className="font-display text-2xl font-light text-ink bp-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-mute bp-mute">
                    {step.detail}
                  </p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}