import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Magnetic from "@/components/shared/Magnetic";
import { CurtainImage, Reveal, SplitLines } from "@/components/shared/Reveal";
import { getDb } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

/** Break a headline into two balanced lines for the masked reveal. */
function titleLines(title: string): string[] {
  const words = title.split(" ");
  if (words.length < 4) return [title];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = getDb().posts.find((p) => p.slug === slug && p.published);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.createdAt,
      tags: post.tags,
      images: [{ url: post.cover }],
    },
  };
}

export default async function JournalPostPage({ params }: Params) {
  const { slug } = await params;
  const post = getDb().posts.find((p) => p.slug === slug && p.published);
  if (!post) notFound();

  const shareUrl = `https://studionavpreet.in/journal/${post.slug}`;
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `${post.title} — ${shareUrl}`
  )}`;

  return (
    <article className="mx-auto max-w-7xl px-5 pb-28 pt-32 md:px-10 md:pt-40">
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="mx-auto max-w-4xl">
        <Reveal>
          <Link
            href="/journal"
            data-cursor="Back"
            className="text-xs uppercase tracking-widest2 text-ink-mute bp-mute transition-colors duration-300 hover:text-terra"
          >
            ← Journal
          </Link>
        </Reveal>

        <h1 className="display-xl mt-8">
          <SplitLines lines={titleLines(post.title)} delay={0.1} />
        </h1>

        <Reveal delay={0.3}>
          <div className="mt-8 flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute">
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            <span aria-hidden className="h-px w-6 bg-ink/25" />
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="border border-ink/20 px-2.5 py-1 text-[10px] [html.blueprint_&]:border-blueprint-line/50"
              >
                {tag}
              </span>
            ))}
          </div>
        </Reveal>
      </header>

      {/* ── Hero cover ───────────────────────────────────────── */}
      <CurtainImage className="mt-12 w-full" delay={0.15}>
        <div className="relative aspect-[16/9] w-full md:aspect-[21/10]">
          <Image
            src={post.cover}
            alt={post.title}
            fill
            priority
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="object-cover"
          />
        </div>
      </CurtainImage>

      {/* ── Body ─────────────────────────────────────────────── */}
      <div className="mx-auto mt-14 max-w-[68ch] md:mt-20">
        {post.body.map((paragraph, i) => (
          <Reveal key={i} delay={Math.min(i * 0.05, 0.2)}>
            <p
              className={
                i === 0
                  ? "mb-7 text-base leading-[1.9] text-ink-soft bp-ink md:text-lg first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-[3.6em] first-letter:font-light first-letter:leading-[0.75] first-letter:text-terra"
                  : "mb-7 text-base leading-[1.9] text-ink-soft bp-ink md:text-lg"
              }
            >
              {paragraph}
            </p>
          </Reveal>
        ))}

        {/* ── Share ──────────────────────────────────────────── */}
        <Reveal className="hairline mt-12 flex flex-wrap items-center justify-between gap-4 pt-6">
          <p className="text-xs uppercase tracking-widest2 text-ink-mute bp-mute">
            Found this useful?
          </p>
          <a
            href={whatsappShare}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="Share"
            className="inline-flex items-center gap-2.5 text-xs uppercase tracking-widest2 text-terra transition-colors duration-300 hover:text-terra-deep"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              className="h-4 w-4"
              aria-hidden
            >
              <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" />
              <path d="M8.8 9.2c.3 2.6 3.4 5.7 6 6l1.4-1.4-1.9-1.2-1 .7a6.4 6.4 0 0 1-2.6-2.6l.7-1-1.2-1.9-1.4 1.4Z" />
            </svg>
            Share on WhatsApp
          </a>
        </Reveal>
      </div>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <Reveal className="mx-auto mt-20 max-w-4xl border border-ink/15 bg-grid-faint bp-grid p-8 text-center [html.blueprint_&]:border-blueprint-line/50 md:p-12">
        <p className="eyebrow bp-accent">From reading to building</p>
        <h2 className="display-lg mt-4">Discuss your project.</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-mute bp-mute">
          A plot in Kharar, a flat in Mohali, a facade that needs a face — the
          first conversation is free.
        </p>
        <div className="mt-8">
          <Magnetic>
            <Link href="/book" data-cursor="Book" className="btn-primary">
              Book a consultation
              <span aria-hidden>→</span>
            </Link>
          </Magnetic>
        </div>
      </Reveal>
    </article>
  );
}
