import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import { getDb } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Notes from the drawing board — climate, craft and the practice of architecture in Punjab, by Studio Navpreet Kaur.",
  alternates: { canonical: "/journal" },
};

export default function JournalPage() {
  const posts = getDb()
    .posts.filter((p) => p.published)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <section className="mx-auto max-w-7xl px-5 pb-28 pt-32 md:px-10 md:pt-40">
      <header className="max-w-3xl">
        <Reveal>
          <p className="eyebrow bp-accent">Journal</p>
        </Reveal>
        <h1 className="display-xl mt-5">
          <SplitLines lines={["Notes from", "the drawing board."]} delay={0.1} />
        </h1>
        <Reveal delay={0.3}>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-mute bp-mute md:text-lg">
            What we&apos;re thinking about between site visits — courtyards,
            brick, light, and what an architect actually does for you.
          </p>
        </Reveal>
      </header>

      <div className="mt-16">
        {posts.map((post, i) => (
          <Reveal key={post.id} delay={Math.min(i * 0.07, 0.35)}>
            <Link
              href={`/journal/${post.slug}`}
              data-cursor="Read"
              className="group hairline grid grid-cols-1 gap-6 py-10 md:grid-cols-12 md:gap-10 md:py-12"
            >
              <div className="relative aspect-[16/10] overflow-hidden md:col-span-4 md:aspect-[4/3]">
                <Image
                  src={post.cover}
                  alt={post.title}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-swift group-hover:scale-[1.045]"
                />
              </div>

              <div className="flex flex-col justify-center md:col-span-8">
                <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute">
                  <time dateTime={post.createdAt}>
                    {formatDate(post.createdAt)}
                  </time>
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

                <h2 className="mt-4 font-display text-2xl font-light leading-tight transition-colors duration-300 group-hover:text-terra md:text-4xl">
                  {post.title}
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-mute bp-mute md:text-base">
                  {post.excerpt}
                </p>
                <span className="mt-5 text-xs uppercase tracking-widest2 text-terra transition-transform duration-300 ease-swift group-hover:translate-x-2">
                  Read entry →
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
        <div className="hairline" aria-hidden />
      </div>

      {posts.length === 0 && (
        <p className="hairline mt-10 py-16 text-center text-ink-mute bp-mute">
          The first entry is being drafted — check back soon.
        </p>
      )}
    </section>
  );
}
