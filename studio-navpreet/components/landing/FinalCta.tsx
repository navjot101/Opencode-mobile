"use client";

import Link from "next/link";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import Magnetic from "@/components/shared/Magnetic";

export default function FinalCta({
  phone,
  whatsapp,
  email,
}: {
  phone: string;
  whatsapp: string;
  email: string;
}) {
  const tel = `tel:${phone.replace(/[^\d+]/g, "")}`;
  const wa = `https://wa.me/${whatsapp}`;

  return (
    <section className="bg-ink text-ivory bp-surface bp-grid">
      <div className="mx-auto max-w-7xl px-6 py-28 md:px-10 md:py-40">
        <Reveal>
          <p className="eyebrow mb-8 text-terra-soft bp-accent">
            Start a conversation
          </p>
        </Reveal>

        <h2 className="display-hero text-ivory bp-ink">
          <SplitLines lines={["Let’s design"]} />
          <SplitLines
            lines={["your home."]}
            delay={0.12}
            lineClassName="italic text-terra-soft bp-accent"
          />
        </h2>

        <Reveal delay={0.2} className="mt-12">
          <Magnetic strength={0.35}>
            <Link
              href="/book"
              data-cursor="book"
              className="inline-flex items-center gap-3 bg-ivory px-8 py-5 text-sm uppercase tracking-widest2 text-ink transition-colors duration-300 hover:bg-terra hover:text-ivory [html.blueprint_&]:bg-blueprint-glow [html.blueprint_&]:text-blueprint-deep"
            >
              Book a consultation <span aria-hidden>→</span>
            </Link>
          </Magnetic>
        </Reveal>

        <Reveal delay={0.3} className="mt-16">
          <div className="flex flex-col gap-4 border-t border-ivory/15 pt-8 text-sm sm:flex-row sm:items-center sm:gap-10 [html.blueprint_&]:border-blueprint-line/40">
            <a
              href={tel}
              data-cursor="call"
              className="text-ivory/70 transition-colors hover:text-ivory bp-mute"
            >
              {phone}
            </a>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="chat"
              className="text-ivory/70 transition-colors hover:text-ivory bp-mute"
            >
              WhatsApp →
            </a>
            <a
              href={`mailto:${email}`}
              data-cursor="write"
              className="text-ivory/70 transition-colors hover:text-ivory bp-mute"
            >
              {email}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}