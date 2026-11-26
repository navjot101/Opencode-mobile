"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";
import { SplitLines } from "@/components/shared/Reveal";

/**
 * Full-bleed case-study hero. The cover drifts slower than the page
 * (transform-only parallax); title reveals over a soft ink scrim.
 */
export default function ProjectHero({
  cover,
  title,
  category,
  year,
}: {
  cover: string;
  title: string;
  category: string;
  year: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);

  return (
    <div
      ref={ref}
      className="relative h-[62vh] min-h-[420px] overflow-hidden md:h-[80vh]"
    >
      <motion.div
        style={reduced ? undefined : { y }}
        className="absolute inset-x-0 -top-[10%] h-[120%]"
      >
        <Image
          src={cover}
          alt={title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </motion.div>

      {/* scrim for legibility */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/10 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto max-w-7xl px-5 pb-10 md:px-10 md:pb-14">
          <p className="eyebrow !text-ivory/80 [html.blueprint_&]:!text-blueprint-glow">
            {category} · {year}
          </p>
          <h1 className="display-xl mt-4 max-w-4xl text-ivory [html.blueprint_&]:text-blueprint-glow">
            <SplitLines lines={[title]} />
          </h1>
        </div>
      </div>
    </div>
  );
}
