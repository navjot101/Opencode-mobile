"use client";

import Link from "next/link";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import type { Settings } from "@/lib/types";

export default function Services({
  services,
}: {
  services: Settings["services"];
}) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:px-10 md:py-36">
      <Reveal>
        <p className="eyebrow mb-5">What we do</p>
      </Reveal>
      <h2 className="display-xl mb-16 text-ink bp-ink">
        <SplitLines lines={["One architect.", "Every discipline."]} />
      </h2>

      <div className="border-b border-ink/10">
        {services.map((service, i) => (
          <Reveal key={service.title} delay={0.05 * i} y={24}>
            <Link
              href="/book"
              data-cursor="start"
              className="group hairline grid grid-cols-[2.5rem_1fr_2rem] items-baseline gap-4 py-8 transition-transform duration-500 ease-swift hover:translate-x-2 md:grid-cols-[4rem_1.1fr_1fr_3rem] md:gap-8 md:py-10 md:hover:translate-x-4"
            >
              <span className="font-body text-xs tracking-widest2 text-brass">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="display-lg text-ink bp-ink transition-colors duration-300 group-hover:text-terra">
                {service.title}
              </span>
              <span className="col-span-2 col-start-2 text-sm leading-relaxed text-ink-mute bp-mute md:col-span-1 md:col-start-auto md:max-w-md">
                {service.description}
              </span>
              <span
                aria-hidden
                className="hidden -translate-x-3 text-2xl text-terra opacity-0 transition-all duration-500 ease-swift group-hover:translate-x-0 group-hover:opacity-100 md:block bp-accent"
              >
                →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}