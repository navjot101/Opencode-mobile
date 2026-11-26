"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CurtainImage } from "@/components/shared/Reveal";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "Residential",
  "Interiors",
  "Commercial",
  "Concept",
] as const;

type Category = (typeof CATEGORIES)[number];

/**
 * Asymmetric editorial spans — alternating wide/tall cards with staggered
 * vertical offsets so the grid reads like a gallery wall, not a card table.
 */
const SPAN_PATTERN = [
  { span: "md:col-span-7", aspect: "aspect-[16/11]", offset: "" },
  { span: "md:col-span-5", aspect: "aspect-[3/4]", offset: "md:mt-24" },
  { span: "md:col-span-5", aspect: "aspect-[3/4]", offset: "" },
  { span: "md:col-span-7", aspect: "aspect-[16/11]", offset: "md:mt-24" },
] as const;

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function ProjectGrid({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState<Category>("All");
  const reduced = useReducedMotion();

  const filtered =
    category === "All"
      ? projects
      : projects.filter((p) => p.category === category);

  return (
    <div>
      {/* ── Filter chips ─────────────────────────────────────── */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter projects by category"
      >
        {CATEGORIES.map((c) => {
          const active = category === c;
          return (
            <button
              key={c}
              role="tab"
              aria-selected={active}
              data-cursor="Filter"
              onClick={() => setCategory(c)}
              className={cn(
                "relative px-4 py-2 text-[11px] uppercase tracking-widest2 transition-colors duration-300",
                active
                  ? "text-ivory [html.blueprint_&]:text-blueprint-deep"
                  : "text-ink-mute bp-mute hover:text-terra"
              )}
            >
              {active && (
                <motion.span
                  layoutId="project-chip-active"
                  className="absolute inset-0 bg-ink [html.blueprint_&]:bg-blueprint-glow"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.45, ease: EASE }
                  }
                />
              )}
              <span className="relative z-10">{c}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-6 text-xs uppercase tracking-widest2 text-ink-mute bp-mute">
        {String(filtered.length).padStart(2, "0")}{" "}
        {filtered.length === 1 ? "project" : "projects"}
      </p>

      {/* ── Editorial grid ───────────────────────────────────── */}
      <motion.div
        layout={!reduced}
        className="mt-10 grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-12 md:gap-y-20"
      >
        <AnimatePresence mode="popLayout">
          {filtered.map((p, i) => {
            const pattern = SPAN_PATTERN[i % SPAN_PATTERN.length];
            const wide = pattern.span === "md:col-span-7";
            return (
              <motion.div
                key={p.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                transition={
                  reduced ? { duration: 0 } : { duration: 0.55, ease: EASE }
                }
                className={cn("col-span-1", pattern.span, pattern.offset)}
              >
                <Link
                  href={`/projects/${p.slug}`}
                  className="group block"
                  data-cursor="View"
                >
                  <CurtainImage className="w-full">
                    <div className={cn("relative w-full", pattern.aspect)}>
                      <Image
                        src={p.cover}
                        alt={p.title}
                        fill
                        sizes={
                          wide
                            ? "(min-width: 768px) 58vw, 100vw"
                            : "(min-width: 768px) 42vw, 100vw"
                        }
                        className="object-cover transition-transform duration-700 ease-swift group-hover:scale-[1.045]"
                      />
                      {/* terra overlay line — draws in on hover */}
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 z-20 h-[3px] origin-left scale-x-0 bg-terra transition-transform duration-500 ease-swift group-hover:scale-x-100"
                      />
                    </div>
                  </CurtainImage>

                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <p className="eyebrow bp-accent">
                        {String(i + 1).padStart(2, "0")} · {p.category}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-light leading-tight transition-colors duration-300 group-hover:text-terra md:text-3xl">
                        {p.title}
                      </h3>
                    </div>
                    <p className="shrink-0 text-right text-xs leading-relaxed text-ink-mute bp-mute">
                      {p.location}
                      <br />
                      {p.year}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {filtered.length === 0 && (
        <div className="hairline mt-10 py-16 text-center">
          <p className="font-display text-2xl font-light">
            Nothing in this room yet.
          </p>
          <p className="mt-2 text-sm text-ink-mute bp-mute">
            New {category.toLowerCase()} work is on the drawing board — check
            back soon.
          </p>
        </div>
      )}
    </div>
  );
}
