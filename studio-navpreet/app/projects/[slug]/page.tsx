import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd, { studioSchema } from "@/components/content/JsonLd";
import ModelSection from "@/components/content/ModelSection";
import ProjectHero from "@/components/content/ProjectHero";
import Magnetic from "@/components/shared/Magnetic";
import { CurtainImage, Reveal } from "@/components/shared/Reveal";
import { getDb } from "@/lib/store";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = getDb().projects.find(
    (p) => p.slug === slug && p.published
  );
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title: project.title,
      description: project.summary,
      type: "article",
      images: [{ url: project.cover }],
    },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const db = getDb();
  const published = db.projects.filter((p) => p.published);
  const index = published.findIndex((p) => p.slug === slug);
  const project = published[index];
  if (!project) notFound();

  const prev = index > 0 ? published[index - 1] : null;
  const next = index < published.length - 1 ? published[index + 1] : null;

  const meta = [
    { label: "Location", value: project.location },
    { label: "Year", value: project.year },
    { label: "Area", value: project.area },
    { label: "Category", value: project.category },
  ];

  return (
    <article className="pb-28">
      <JsonLd data={studioSchema(db.settings)} />

      {/* ── Parallax hero ────────────────────────────────────── */}
      <ProjectHero
        cover={project.cover}
        title={project.title}
        category={project.category}
        year={project.year}
      />

      {/* ── Meta row ─────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal className="grid grid-cols-2 gap-x-8 gap-y-6 pt-10 md:grid-cols-4">
          {meta.map((m) => (
            <div key={m.label} className="hairline pt-4">
              <p className="text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
                {m.label}
              </p>
              <p className="mt-1.5 font-display text-lg font-light">
                {m.value}
              </p>
            </div>
          ))}
        </Reveal>

        {/* ── Editorial description ──────────────────────────── */}
        <div className="mt-16 grid gap-10 md:mt-24 md:grid-cols-12">
          <Reveal className="md:col-span-4">
            <p className="eyebrow bp-accent">The project</p>
            <p className="mt-4 font-display text-xl font-light leading-snug text-ink-soft bp-ink md:text-2xl">
              {project.summary}
            </p>
          </Reveal>
          <div className="space-y-6 md:col-span-7 md:col-start-6">
            {project.description.map((paragraph, i) => (
              <Reveal key={i} delay={i * 0.08}>
                <p className="max-w-[62ch] text-base leading-[1.85] text-ink-soft bp-ink md:text-lg">
                  {paragraph}
                </p>
              </Reveal>
            ))}
          </div>
        </div>

        {/* ── Gallery ────────────────────────────────────────── */}
        {project.gallery.length > 0 && (
          <div className="mt-20 grid grid-cols-1 gap-8 md:mt-28 md:grid-cols-12 md:gap-10">
            {project.gallery.map((src, i) => {
              const full = i % 3 === 0;
              return (
                <CurtainImage
                  key={src + i}
                  delay={(i % 2) * 0.12}
                  className={cn(
                    "w-full",
                    full ? "md:col-span-12" : "md:col-span-6"
                  )}
                >
                  <div
                    className={cn(
                      "relative w-full",
                      full ? "aspect-[16/9] md:aspect-[21/10]" : "aspect-[4/3]"
                    )}
                  >
                    <Image
                      src={src}
                      alt={`${project.title} — photograph ${i + 1}`}
                      fill
                      sizes={
                        full
                          ? "(min-width: 768px) 90vw, 100vw"
                          : "(min-width: 768px) 45vw, 100vw"
                      }
                      className="object-cover"
                    />
                  </div>
                </CurtainImage>
              );
            })}
          </div>
        )}

        {/* ── Interactive model / demo CTA ───────────────────── */}
        <div className="mt-20 md:mt-28">
          {project.modelUrl ? (
            <ModelSection url={project.modelUrl} title={project.title} />
          ) : (
            <Reveal>
              <Link
                href="/experience"
                data-cursor="Walk"
                className="group block border border-ink/15 bg-grid-faint bp-grid p-8 transition-colors duration-300 hover:border-terra [html.blueprint_&]:border-blueprint-line/50 md:p-12"
              >
                <p className="eyebrow bp-accent">Interactive model</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
                  <h2 className="display-lg max-w-xl">
                    Walk our demo courtyard house.
                  </h2>
                  <span className="text-sm uppercase tracking-widest2 text-terra transition-transform duration-300 ease-swift group-hover:translate-x-2">
                    Enter the 3D experience →
                  </span>
                </div>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-mute bp-mute">
                  This project&apos;s model lives in the studio — but you can
                  walk a full courtyard house in 3D right now, in your browser.
                </p>
              </Link>
            </Reveal>
          )}
        </div>

        {/* ── Prev / next ────────────────────────────────────── */}
        {(prev || next) && (
          <nav
            aria-label="More projects"
            className="mt-20 grid gap-px md:mt-28 md:grid-cols-2"
          >
            {prev ? (
              <Link
                href={`/projects/${prev.slug}`}
                data-cursor="Prev"
                className="group hairline py-8 pr-6"
              >
                <p className="text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
                  ← Previous project
                </p>
                <p className="mt-3 font-display text-2xl font-light transition-colors duration-300 group-hover:text-terra">
                  {prev.title}
                </p>
              </Link>
            ) : (
              <div className="hairline hidden md:block" aria-hidden />
            )}
            {next && (
              <Link
                href={`/projects/${next.slug}`}
                data-cursor="Next"
                className="group hairline py-8 md:text-right"
              >
                <p className="text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
                  Next project →
                </p>
                <p className="mt-3 font-display text-2xl font-light transition-colors duration-300 group-hover:text-terra">
                  {next.title}
                </p>
              </Link>
            )}
          </nav>
        )}

        {/* ── Start your project ─────────────────────────────── */}
        <Reveal className="mt-20 text-center md:mt-28">
          <p className="eyebrow bp-accent">Your site could be next</p>
          <h2 className="display-lg mx-auto mt-4 max-w-2xl">
            Start your project.
          </h2>
          <div className="mt-8">
            <Magnetic>
              <Link href="/book" data-cursor="Book" className="btn-primary">
                Book a consultation
                <span aria-hidden>→</span>
              </Link>
            </Magnetic>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
