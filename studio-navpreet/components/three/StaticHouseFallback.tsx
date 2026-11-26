"use client";

// ─── Static fallback ──────────────────────────────────────────────────────────
// An axonometric line drawing of the courtyard house, drawn in SVG. Shown when
// WebGL is unavailable, the context is lost, or (hero only) the visitor prefers
// reduced motion. Pure markup — zero GPU cost, blueprint-aware via currentColor.

import { cn } from "@/lib/utils";

export interface StaticHouseFallbackProps {
  message?: string;
  className?: string;
  /** hero = transparent, viewer = framed surface */
  variant?: "hero" | "viewer";
}

export default function StaticHouseFallback({
  message,
  className,
  variant = "viewer",
}: StaticHouseFallbackProps) {
  return (
    <div
      role="img"
      aria-label={message ?? "Line drawing of a courtyard house"}
      className={cn(
        "grid place-items-center overflow-hidden",
        variant === "viewer" && "bg-ivory-soft bp-surface bg-grid-faint",
        className
      )}
    >
      <div className="flex w-full max-w-md flex-col items-center gap-5 px-6 py-8">
        <svg
          viewBox="0 0 400 300"
          fill="none"
          className="w-full text-ink/70 bp-ink"
          aria-hidden="true"
        >
          <g stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
            {/* footprint */}
            <path d="M60 210 L200 270 L340 210 L200 150 Z" />
            {/* wall tops */}
            <path d="M60 140 L200 200 L340 140 L200 80 Z" />
            {/* verticals */}
            <path d="M60 210 V140 M200 270 V200 M340 210 V140 M200 150 V80" />
            {/* courtyard, open to sky */}
            <path d="M137 110 L200 137 L263 110 L200 83 Z" opacity="0.9" />
            <path d="M137 180 L200 207 L263 180 L200 153 Z" opacity="0.45" />
            <path d="M137 110 V180 M263 110 V180 M200 137 V207" opacity="0.45" />
            {/* parapet hint */}
            <path d="M60 132 L200 192 L340 132" opacity="0.35" />
          </g>
          <g stroke="#C4623A" strokeWidth="1.6" className="bp-accent" opacity="0.9">
            {/* main door on the front-left face */}
            <path d="M118 235 L118 205 L142 215 L142 245 Z" />
            {/* tulsi chowk in the courtyard */}
            <path d="M192 176 L200 180 L208 176 L200 172 Z" />
            <path d="M200 176 V166" />
            {/* jaali ticks on the front-right face */}
            <path d="M252 218 L262 214 M262 222 L272 218 M272 226 L282 222" opacity="0.8" />
          </g>
          <g stroke="currentColor" strokeWidth="1" opacity="0.35">
            {/* windows */}
            <path d="M240 230 L268 218 M240 218 L268 206" />
            <path d="M90 190 L112 180 M90 178 L112 168" />
          </g>
        </svg>
        {message ? (
          <p className="text-center font-body text-sm leading-relaxed text-ink-mute bp-mute">
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
