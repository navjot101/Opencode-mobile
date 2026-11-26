"use client";

// ─── Viewer chrome ────────────────────────────────────────────────────────────
// Touch-friendly (44px targets) editorial controls: Orbit/Walk toggle, day/night,
// reset, fullscreen, and the section-cut slider. Blueprint-aware via the shared
// BlueprintProvider + bp-* classes.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useBlueprint } from "@/components/shared/BlueprintProvider";

export type ViewerMode = "orbit" | "walk";

export interface ViewerChromeProps {
  mode: ViewerMode;
  onMode: (mode: ViewerMode) => void;
  night: boolean;
  onToggleNight: () => void;
  /** 0..100 */
  section: number;
  onSection: (value: number) => void;
  onReset: () => void;
  onFullscreen: () => void;
  fullscreen: boolean;
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center border border-ink/20 bg-ivory/85 text-ink backdrop-blur-sm transition-colors hover:border-terra hover:text-terra bp-surface bp-ink"
    >
      {children}
    </button>
  );
}

const icon = "h-[18px] w-[18px]";
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export default function ViewerChrome({
  mode,
  onMode,
  night,
  onToggleNight,
  section,
  onSection,
  onReset,
  onFullscreen,
  fullscreen,
}: ViewerChromeProps) {
  const { blueprint } = useBlueprint();

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3">
      {/* top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex border border-ink/20 bg-ivory/85 backdrop-blur-sm bp-surface">
          {(["orbit", "walk"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => onMode(m)}
              className={cn(
                "h-11 px-4 text-[11px] uppercase tracking-widest2 transition-colors",
                mode === m
                  ? blueprint
                    ? "bg-blueprint-glow text-blueprint-deep"
                    : "bg-ink text-ivory"
                  : "text-ink-mute hover:text-terra bp-mute"
              )}
            >
              {m === "orbit" ? "Orbit" : "Walk"}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex gap-2">
          <IconButton
            label={night ? "Switch to day" : "Switch to night"}
            onClick={onToggleNight}
          >
            {night ? (
              <svg viewBox="0 0 24 24" className={icon} {...stroke} aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className={icon} {...stroke} aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            )}
          </IconButton>
          <IconButton label="Reset view" onClick={onReset}>
            <svg viewBox="0 0 24 24" className={icon} {...stroke} aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
          </IconButton>
          <IconButton
            label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={onFullscreen}
          >
            {fullscreen ? (
              <svg viewBox="0 0 24 24" className={icon} {...stroke} aria-hidden="true">
                <path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className={icon} {...stroke} aria-hidden="true">
                <path d="M4 9V4h5m11 0h-5v5M4 15v5h5m11 0h-5v-5" />
              </svg>
            )}
          </IconButton>
        </div>
      </div>

      {/* bottom row */}
      <div className="flex items-end justify-end gap-3">
        <div className="pointer-events-auto w-44 border border-ink/20 bg-ivory/85 px-3 pb-1 pt-2 backdrop-blur-sm bp-surface">
          <div className="flex items-baseline justify-between text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
            <span>Section</span>
            <span className="tabular-nums">{section}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={section}
            aria-label="Section cut"
            onChange={(e) => onSection(Number(e.target.value))}
            className="h-8 w-full cursor-pointer accent-terra"
          />
        </div>
      </div>
    </div>
  );
}
