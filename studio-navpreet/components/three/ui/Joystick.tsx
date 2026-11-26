"use client";

// ─── Virtual joystick (hand-rolled, zero deps) ────────────────────────────────
// Pointer-event based nipple-style stick. Writes a normalized vector into a
// ref (no React re-renders per move); the knob follows via direct style writes.

import { useRef, type PointerEvent, type RefObject } from "react";
import { cn } from "@/lib/utils";

const RADIUS = 40;

export interface JoystickProps {
  move: RefObject<{ x: number; y: number }>;
  className?: string;
}

export default function Joystick({ move, className }: JoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);

  const setKnob = (x: number, y: number) => {
    if (knobRef.current)
      knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const update = (e: PointerEvent<HTMLDivElement>) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob(dx, dy);
    if (move.current) {
      move.current.x = dx / RADIUS;
      move.current.y = -dy / RADIUS;
    }
  };

  const release = (e: PointerEvent<HTMLDivElement>) => {
    if (activeId.current !== e.pointerId) return;
    activeId.current = null;
    setKnob(0, 0);
    if (move.current) {
      move.current.x = 0;
      move.current.y = 0;
    }
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Movement joystick"
      className={cn(
        "relative h-28 w-28 touch-none select-none rounded-full",
        "border border-ink/25 bg-ivory/60 backdrop-blur-sm bp-surface",
        className
      )}
      onPointerDown={(e) => {
        if (activeId.current !== null) return;
        activeId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => {
        if (activeId.current === e.pointerId) update(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="pointer-events-none absolute inset-3 rounded-full border border-ink/10 bp-surface" />
      <div
        ref={knobRef}
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 rounded-full bg-terra shadow-md transition-transform duration-75"
      />
    </div>
  );
}
