import Link from "next/link";
import { Reveal } from "@/components/shared/Reveal";

/**
 * 404 — a floor plan for a room that was never drawn.
 * The house has walls, a door and a window; the roof is still a dashed line.
 */
export default function NotFound() {
  return (
    <section className="relative grid min-h-[85vh] place-items-center overflow-hidden bg-grid-faint bp-grid px-5 pb-24 pt-32">
      <div className="relative text-center">
        {/* house with a missing roof */}
        <Reveal>
          <svg
            viewBox="0 0 120 96"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mx-auto h-28 w-auto text-ink-mute bp-mute md:h-36"
            aria-hidden
          >
            {/* walls + floor */}
            <path d="M24 44v44h72V44" />
            {/* door */}
            <path d="M52 88V66h16v22" />
            <circle cx="64.5" cy="77" r="0.6" fill="currentColor" />
            {/* window */}
            <rect x="30" y="52" width="12" height="12" />
            <path d="M36 52v12M30 58h12" />
            <rect x="78" y="52" width="12" height="12" />
            <path d="M84 52v12M78 58h12" />
            {/* the roof that isn't there — dashed terra ghost */}
            <path
              d="M16 46 60 12l44 34"
              strokeDasharray="4 6"
              className="text-terra"
              stroke="currentColor"
            />
            {/* crane hook, waiting */}
            <path d="M60 2v6" className="text-terra" stroke="currentColor" />
            <path
              d="M57 8h6l-3 5-3-5Z"
              className="text-terra"
              stroke="currentColor"
            />
          </svg>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="display-hero mt-2 select-none text-ink/90 bp-ink">
            404
          </p>
        </Reveal>

        <Reveal delay={0.2}>
          <p className="eyebrow bp-accent mt-2">Error · sheet not found</p>
          <h1 className="display-lg mt-4">
            This room doesn&apos;t exist (yet).
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-mute bp-mute">
            The page you&apos;re looking for was never drawn — or it&apos;s
            still on the tracing paper. Let&apos;s get you back to built work.
          </p>
        </Reveal>

        <Reveal delay={0.3}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/" data-cursor="Home" className="btn-primary">
              Back home
            </Link>
            <Link href="/projects" data-cursor="Work" className="btn-outline">
              See the projects
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
