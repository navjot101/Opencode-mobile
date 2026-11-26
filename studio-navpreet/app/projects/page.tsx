import type { Metadata } from "next";
import ProjectGrid from "@/components/content/ProjectGrid";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import { getDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Built work and design studies by Studio Navpreet Kaur — courtyard homes, warm-minimal interiors and crafted commercial facades across Kharar, Mohali and Chandigarh.",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  const projects = getDb().projects.filter((p) => p.published);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-28 pt-32 md:px-10 md:pt-40">
      {/* ── Editorial header ─────────────────────────────────── */}
      <header className="max-w-3xl">
        <Reveal>
          <p className="eyebrow bp-accent">Portfolio</p>
        </Reveal>
        <h1 className="display-xl mt-5">
          <SplitLines lines={["Built work", "& studies."]} delay={0.1} />
        </h1>
        <Reveal delay={0.3}>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-mute bp-mute md:text-lg">
            Every project starts with the site, the climate and the family.
            Here is what that listening has built — homes, interiors, facades,
            and a few ideas still on the board.
          </p>
        </Reveal>
      </header>

      <div className="hairline mt-14 pt-10">
        <ProjectGrid projects={projects} />
      </div>
    </section>
  );
}
