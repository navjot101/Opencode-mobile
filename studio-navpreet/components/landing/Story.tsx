"use client";

import Image from "next/image";
import { CurtainImage, Reveal, SplitLines } from "@/components/shared/Reveal";
import BrassRule from "./BrassRule";

const PORTRAIT =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=70";

export default function Story({ bio }: { bio: string[] }) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24 md:px-10 md:py-36">
      <div className="grid gap-12 md:grid-cols-12 md:gap-16">
        {/* Portrait */}
        <div className="md:col-span-5">
          <CurtainImage className="aspect-[3/4] w-full">
            <Image
              src={PORTRAIT}
              alt="Navpreet Kaur, principal architect of Studio Navpreet Kaur"
              fill
              sizes="(min-width: 768px) 38vw, 100vw"
              className="object-cover"
            />
          </CurtainImage>
          <Reveal delay={0.3} className="mt-4 flex items-baseline justify-between">
            <p className="font-display text-2xl italic text-ink bp-ink">
              Navpreet Kaur
            </p>
            <p className="eyebrow text-ink-mute bp-mute">Principal Architect</p>
          </Reveal>
        </div>

        {/* Editorial copy */}
        <div className="md:col-span-7 md:pt-10">
          <Reveal>
            <p className="eyebrow mb-6">The Studio</p>
          </Reveal>
          <h2 className="display-xl text-ink bp-ink">
            <SplitLines lines={["New practice.", "Seasoned hands."]} />
          </h2>

          <BrassRule className="my-10 max-w-xs" />

          <div className="max-w-xl space-y-6">
            {bio.map((paragraph, i) => (
              <Reveal key={i} delay={0.08 * i}>
                <p className="text-base leading-relaxed text-ink-soft bp-mute md:text-lg">
                  {paragraph}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}