"use client";

import { CountUp, Reveal } from "@/components/shared/Reveal";
import BrassRule from "./BrassRule";
import { cn } from "@/lib/utils";
import type { Settings } from "@/lib/types";

export default function Stats({ stats }: { stats: Settings["stats"] }) {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 md:px-10 md:pb-36">
      <BrassRule className="mb-2" />
      <div className="grid grid-cols-2 md:grid-cols-4">
        {stats.map((stat, i) => (
          <Reveal
            key={stat.label}
            delay={0.08 * i}
            className={cn(
              "border-ink/10 px-2 py-10 bp-surface md:px-8",
              i % 2 === 1 && "border-l",
              i >= 2 && "border-t md:border-t-0",
              i > 0 && "md:border-l"
            )}
          >
            <CountUp
              value={stat.value}
              suffix={stat.suffix}
              className="font-display text-5xl font-light text-ink bp-ink md:text-6xl"
            />
            <p className="eyebrow mt-4 text-ink-mute bp-mute">{stat.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}