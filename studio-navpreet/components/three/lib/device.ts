"use client";

// ─── Device / environment profiling hooks ─────────────────────────────────────
// Everything here is client-only and cheap: one matchMedia read, one throwaway
// WebGL probe, one IntersectionObserver. Used to keep the 3D scenes fast on
// low-end mobile hardware.

import { useEffect, useState, type RefObject } from "react";

export interface DeviceProfile {
  /** Coarse pointer (touch-first device). */
  coarse: boolean;
  /** Small viewport (phone-sized). */
  small: boolean;
  /** Low-end CPU / memory heuristic. */
  lowEnd: boolean;
  /** prefers-reduced-motion. */
  reducedMotion: boolean;
  /** WebGL available at all. */
  webgl: boolean;
}

function probeWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return false;
    // Free the probe context immediately.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function readProfile(): DeviceProfile {
  if (typeof window === "undefined") {
    return {
      coarse: false,
      small: false,
      lowEnd: false,
      reducedMotion: false,
      webgl: true,
    };
  }
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 768;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowEnd =
    (navigator.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 4);
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  return { coarse, small, lowEnd, reducedMotion, webgl: probeWebGL() };
}

/** Stable device profile; reduced-motion stays live via media listener. */
export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(readProfile);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () =>
      setProfile((p) => ({ ...p, reducedMotion: mq.matches }));
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return profile;
}

/**
 * True while the element is near the viewport AND the tab is visible.
 * Drive Canvas frameloop with this so offscreen scenes cost zero frames.
 */
export function useSceneActivity(ref: RefObject<HTMLElement | null>): boolean {
  const [active, setActive] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    let inView = true;
    let visible = document.visibilityState === "visible";
    const update = () => setActive(inView && visible);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        update();
      },
      { rootMargin: "160px" }
    );
    io.observe(el);

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      update();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref]);

  return active;
}

/** dpr cap: [1, 1.5] normally, hard 1 on coarse + small or low-end devices. */
export function dprFor(profile: DeviceProfile): [number, number] {
  if (profile.lowEnd || (profile.coarse && profile.small)) return [1, 1];
  return [1, 1.5];
}
