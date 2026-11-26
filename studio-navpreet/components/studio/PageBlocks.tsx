"use client";

// Shared block renderer — used by the public /p/[slug] page AND the
// admin block-editor preview, so what you build is what visitors see.

import dynamic from "next/dynamic";
import type { PageBlock } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CurtainImage, Reveal } from "@/components/shared/Reveal";

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-grid-faint">
      <p className="eyebrow animate-pulse">Loading 3D model…</p>
    </div>
  ),
});

function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function Block({ block }: { block: PageBlock }) {
  switch (block.type) {
    case "hero":
      return (
        <header className="text-center">
          <Reveal>
            <p className="eyebrow">
              {block.subtitle || "Studio Navpreet Kaur"}
            </p>
            <h1 className="display-xl mx-auto mt-4 max-w-4xl text-balance">
              {block.title}
            </h1>
          </Reveal>
          {block.image ? (
            <CurtainImage className="mt-10 border border-ink/10" delay={0.15}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={block.image}
                alt={block.title}
                className="max-h-[560px] w-full object-cover"
              />
            </CurtainImage>
          ) : null}
        </header>
      );

    case "text":
      return (
        <Reveal className="mx-auto max-w-2xl">
          {block.heading ? (
            <h2 className="font-display text-2xl font-light leading-snug md:text-3xl">
              {block.heading}
            </h2>
          ) : null}
          <div className={cn("space-y-5", block.heading && "mt-5")}>
            {paragraphs(block.body).map((p, i) => (
              <p
                key={i}
                className="text-[15px] leading-[1.85] text-ink-soft"
              >
                {p}
              </p>
            ))}
          </div>
        </Reveal>
      );

    case "image":
      return (
        <Reveal>
          <figure>
            <CurtainImage className="border border-ink/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={block.src}
                alt={block.caption ?? ""}
                loading="lazy"
                className="w-full object-cover"
              />
            </CurtainImage>
            {block.caption ? (
              <figcaption className="mt-3 text-center text-[11px] uppercase tracking-widest2 text-ink-mute">
                {block.caption}
              </figcaption>
            ) : null}
          </figure>
        </Reveal>
      );

    case "gallery":
      return (
        <Reveal>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {block.images.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="group overflow-hidden border border-ink/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-swift group-hover:scale-105"
                />
              </div>
            ))}
          </div>
        </Reveal>
      );

    case "model":
      return (
        <Reveal>
          <figure>
            <div className="hairline border border-ink/15 bg-white/40 p-2 md:p-3">
              <div className="h-[380px] md:h-[500px]">
                <ModelViewer url={block.url} className="h-full w-full" />
              </div>
            </div>
            {block.caption ? (
              <figcaption className="mt-3 text-center text-[11px] uppercase tracking-widest2 text-ink-mute">
                {block.caption}
              </figcaption>
            ) : null}
          </figure>
        </Reveal>
      );

    case "quote":
      return (
        <Reveal className="mx-auto max-w-3xl text-center">
          <span aria-hidden className="mx-auto mb-6 block h-px w-16 bg-brass" />
          <blockquote className="font-display text-2xl font-light italic leading-[1.4] text-ink md:text-[2rem]">
            “{block.text}”
          </blockquote>
          {block.author ? (
            <p className="mt-5 text-[11px] uppercase tracking-widest2 text-brass">
              — {block.author}
            </p>
          ) : null}
          <span aria-hidden className="mx-auto mt-6 block h-px w-16 bg-brass" />
        </Reveal>
      );

    case "cta":
      return (
        <Reveal className="text-center">
          <a href={block.href} className="btn-primary">
            {block.label}
            <span aria-hidden>→</span>
          </a>
        </Reveal>
      );
  }
}

export default function PageBlocks({
  blocks,
  className,
}: {
  blocks: PageBlock[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-16 md:space-y-24", className)}>
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}