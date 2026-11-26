"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Reveal } from "@/components/shared/Reveal";
import type { Testimonial } from "@/lib/types";
import { cn } from "@/lib/utils";

const INTERVAL = 6000;

export default function Testimonials({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = testimonials.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      INTERVAL
    );
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (count === 0) return null;
  const active = testimonials[index];

  return (
    <section
      className="mx-auto max-w-5xl px-6 py-24 text-center md:px-10 md:py-36"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Reveal>
        <p className="eyebrow mb-4">Kind words</p>
        <span
          aria-hidden
          className="block select-none font-display text-8xl leading-none text-terra opacity-30 bp-accent"
        >
          “
        </span>
      </Reveal>

      <div className="relative mt-2 min-h-[16rem] md:min-h-[14rem]">
        <AnimatePresence mode="wait">
          <motion.figure
            key={index}
            initial={reduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -24 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <blockquote className="display-lg mx-auto max-w-3xl text-ink bp-ink">
              {active.quote}
            </blockquote>
            <figcaption className="mt-8">
              <p className="font-display text-lg italic text-brass">
                {active.name}
              </p>
              <p className="eyebrow mt-2 text-ink-mute bp-mute">
                {active.detail}
              </p>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>

      {/* manual dots */}
      <div className="mt-10 flex items-center justify-center gap-3">
        {testimonials.map((t, i) => (
          <button
            key={t.name}
            type="button"
            aria-label={`Show testimonial ${i + 1}: ${t.name}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              "p-1 transition-colors duration-300",
              i === index ? "text-terra bp-accent" : "text-ink/25 bp-mute"
            )}
          >
            <span className="block h-2 w-2 rounded-full bg-current" />
          </button>
        ))}
      </div>
    </section>
  );
}