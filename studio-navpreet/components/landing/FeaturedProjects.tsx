"use client";

import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/shared/Reveal";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

/** matchMedia hook — desktop scroll-jacking only where it belongs. */
function useDesktopScroll() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (pointer: fine)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

function ProjectCard({
  project,
  index,
  className,
}: {
  project: Project;
  index: number;
  className?: string;
}) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      data-cursor="view"
      className={cn("group relative block shrink-0", className)}
    >
      {/* ghost number */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-14 -left-3 select-none font-display text-[7rem] leading-none text-ink opacity-[0.06] bp-ink md:-top-20 md:-left-6 md:text-[11rem]"
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="relative aspect-[4/5] overflow-hidden bg-ivory-deep bp-surface">
        <Image
          src={project.cover}
          alt={project.title}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 768px) 38vw, 82vw"
          className="object-cover transition-transform duration-700 ease-swift group-hover:scale-[1.05]"
        />
        <span className="absolute right-4 top-4 bg-ivory/90 px-3 py-1 text-[10px] uppercase tracking-widest2 text-ink bp-surface">
          {project.year}
        </span>
      </div>

      <div className="relative mt-5">
        <p className="eyebrow">{project.category}</p>
        <h3 className="display-lg mt-2 text-ink bp-ink transition-colors duration-300 group-hover:text-terra">
          {project.title}
        </h3>
        <p className="mt-2 text-sm text-ink-mute bp-mute">
          {project.location} · {project.area}
        </p>
      </div>
    </Link>
  );
}

function Intro() {
  return (
    <div>
      <p className="eyebrow mb-5">Selected Work</p>
      <h2 className="display-xl text-ink bp-ink">
        Featured
        <br />
        <span className="italic">projects.</span>
      </h2>
      <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink-mute bp-mute">
        Homes, interiors and facades across Punjab — each one drawn around the
        family or business that lives in it.
      </p>
    </div>
  );
}

function Outro() {
  return (
    <Link
      href="/projects"
      data-cursor="view"
      className="btn-outline self-center"
    >
      View all projects <span aria-hidden>→</span>
    </Link>
  );
}

export default function FeaturedProjects({ projects }: { projects: Project[] }) {
  const reduced = useReducedMotion();
  const desktop = useDesktopScroll();
  const jack = desktop && !reduced;

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState(0);

  // Measure horizontal overflow → 1px vertical scroll = 1px horizontal travel.
  useEffect(() => {
    if (!jack) return;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      setRange(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [jack, projects.length]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -range]);

  /* ── Desktop: sticky scroll-jacked horizontal gallery ── */
  if (jack) {
    return (
      <section
        ref={sectionRef}
        className="relative"
        style={{ height: range > 0 ? `calc(100vh + ${range}px)` : "100vh" }}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <motion.div
            ref={trackRef}
            data-cursor="drag"
            style={{ x }}
            className="flex w-max items-center gap-[6vw] px-[7vw] pt-20 will-change-transform"
          >
            <div className="w-[26vw] shrink-0">
              <Intro />
            </div>
            {projects.map((project, i) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={i}
                className="w-[36vw] lg:w-[30vw]"
              />
            ))}
            <div className="flex w-[24vw] shrink-0 justify-center">
              <Outro />
            </div>
          </motion.div>
          {/* progress hairline */}
          <div className="absolute inset-x-[7vw] bottom-10 h-px bg-ink/10">
            <motion.div
              className="h-full origin-left bg-terra bp-accent"
              style={{ scaleX: scrollYProgress }}
            />
          </div>
        </div>
      </section>
    );
  }

  /* ── Mobile / touch / reduced motion: native swipe with snap ── */
  return (
    <section ref={sectionRef} className="py-24 md:py-32">
      <Reveal className="mx-auto max-w-7xl px-6 md:px-10">
        <Intro />
      </Reveal>
      <div
        data-cursor="drag"
        className="mt-2 flex snap-x snap-mandatory gap-8 overflow-x-auto px-6 pb-4 pt-16 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((project, i) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={i}
            className="w-[80vw] max-w-sm snap-center sm:w-[55vw]"
          />
        ))}
        <div className="flex shrink-0 snap-center items-center pr-6">
          <Outro />
        </div>
      </div>
      <p className="eyebrow mt-4 px-6 text-ink-mute bp-mute md:hidden">
        Swipe →
      </p>
    </section>
  );
}