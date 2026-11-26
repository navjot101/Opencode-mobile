"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Reveal } from "@/components/shared/Reveal";
import { cn } from "@/lib/utils";

// three.js never touches the server bundle.
const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-grid-faint bp-grid">
      <p className="text-xs uppercase tracking-widest2 text-ink-mute bp-mute">
        Loading model…
      </p>
    </div>
  ),
});

/**
 * "Walk this project" — interactive .glb viewer framed in hairlines,
 * with an orbit / first-person walkthrough toggle.
 */
export default function ModelSection({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const [walkthrough, setWalkthrough] = useState(false);

  return (
    <Reveal>
      <div className="hairline pt-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow bp-accent">Interactive model</p>
            <h2 className="display-lg mt-3">Walk this project.</h2>
          </div>

          <div
            className="flex border border-ink/20 [html.blueprint_&]:border-blueprint-line/50"
            role="group"
            aria-label="Model navigation mode"
          >
            {(
              [
                { label: "Orbit", value: false },
                { label: "Walkthrough", value: true },
              ] as const
            ).map((mode) => (
              <button
                key={mode.label}
                data-cursor={mode.label}
                aria-pressed={walkthrough === mode.value}
                onClick={() => setWalkthrough(mode.value)}
                className={cn(
                  "px-5 py-2.5 text-[11px] uppercase tracking-widest2 transition-colors duration-300",
                  walkthrough === mode.value
                    ? "bg-ink text-ivory [html.blueprint_&]:bg-blueprint-glow [html.blueprint_&]:text-blueprint-deep"
                    : "text-ink-mute bp-mute hover:text-terra"
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 border border-ink/15 [html.blueprint_&]:border-blueprint-line/50">
          <div className="relative aspect-[4/3] w-full md:aspect-auto md:h-[560px]">
            <ModelViewer
              url={url}
              walkthrough={walkthrough}
              className="absolute inset-0 h-full w-full"
            />
          </div>
          <div className="hairline flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <p className="text-xs text-ink-mute bp-mute">{title} — study model</p>
            <p className="text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute">
              {walkthrough
                ? "WASD / touch joystick to move"
                : "Drag to orbit · scroll to zoom"}
            </p>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
