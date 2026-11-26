// ─── Material palettes for the procedural house ───────────────────────────────
// Three moods: warm Punjab day, lamplit night, and the site-wide blueprint mode.
// Colors are lerped at runtime (see DemoHouse / SceneEnvironment) so toggles
// animate instead of snapping.

export type MatKey =
  | "wall"
  | "terra"
  | "brass"
  | "floor"
  | "court"
  | "roof"
  | "wood"
  | "dark"
  | "leaf";

export const MAT_KEYS: MatKey[] = [
  "wall",
  "terra",
  "brass",
  "floor",
  "court",
  "roof",
  "wood",
  "dark",
  "leaf",
];

/** Warm daylight — ivory lime plaster, terracotta, brass, kota stone. */
export const DAY_COLORS: Record<MatKey, string> = {
  wall: "#F5F1E8",
  terra: "#C4623A",
  brass: "#B08D4C",
  floor: "#8F887B", // kota stone
  court: "#B99B77", // sun-baked courtyard stone
  roof: "#E7DFCE",
  wood: "#8A6547",
  dark: "#3A3833",
  leaf: "#5F7A4A",
};

/** Night — same materials under a cool moon + warm interior lamps. */
export const NIGHT_COLORS: Record<MatKey, string> = {
  wall: "#6E6A63",
  terra: "#6E3A26",
  brass: "#7A6136",
  floor: "#4A463F",
  court: "#5E4E3C",
  roof: "#5B564C",
  wood: "#4A3626",
  dark: "#232220",
  leaf: "#31402A",
};

/** Blueprint mode — the house becomes a drawing. */
export const BLUEPRINT_COLORS: Record<MatKey, string> = {
  wall: "#1D4076",
  terra: "#3D6CB0",
  brass: "#7FA8E0",
  floor: "#12315E",
  court: "#16386B",
  roof: "#24508F",
  wood: "#2A5596",
  dark: "#0C2347",
  leaf: "#2E6298",
};

export interface SkyMood {
  top: string;
  bottom: string;
  fog: string;
  ground: string;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambient: number;
  lampIntensity: number;
}

export const DAY_SKY: SkyMood = {
  top: "#BFD3E2",
  bottom: "#F2E9D8",
  fog: "#EDE4D2",
  ground: "#D9CFBA",
  sunColor: "#FFE9C4",
  sunIntensity: 1.35,
  sunPos: [20, 26, 12],
  hemiSky: "#DCE8F2",
  hemiGround: "#C9B99A",
  hemiIntensity: 0.85,
  ambient: 0.22,
  lampIntensity: 0,
};

export const NIGHT_SKY: SkyMood = {
  top: "#060D1F",
  bottom: "#1B2740",
  fog: "#141E33",
  ground: "#2A2C33",
  sunColor: "#C9D8F2",
  sunIntensity: 0.22,
  sunPos: [-16, 22, -10],
  hemiSky: "#24344F",
  hemiGround: "#171A22",
  hemiIntensity: 0.3,
  ambient: 0.08,
  lampIntensity: 11,
};

export const BLUEPRINT_SKY: SkyMood = {
  top: "#081C3A",
  bottom: "#0E2A52",
  fog: "#0E2A52",
  ground: "#0B2144",
  sunColor: "#7FA8E0",
  sunIntensity: 0.8,
  sunPos: [18, 26, 10],
  hemiSky: "#3D6CB0",
  hemiGround: "#081C3A",
  hemiIntensity: 0.55,
  ambient: 0.25,
  lampIntensity: 0,
};

export function skyMood(night: boolean, blueprint: boolean): SkyMood {
  if (blueprint) return BLUEPRINT_SKY;
  return night ? NIGHT_SKY : DAY_SKY;
}

// ─── Finish switcher — same house, different facade/material reading ─────────

export type FinishKey = "punjab" | "modern" | "terra";

export const FINISH_LABELS: Record<FinishKey, string> = {
  punjab: "Punjab",
  modern: "Modern",
  terra: "Terra",
};

/** Per-finish overrides applied on top of day palette (not at night/blueprint). */
export const FINISHES: Record<FinishKey, Partial<Record<MatKey, string>>> = {
  punjab: {},
  modern: {
    wall: "#F7F5F0",
    roof: "#E4E2DD",
    terra: "#1C1B18",
    brass: "#B9B6AE",
    floor: "#A9A39A",
  },
  terra: {
    wall: "#E7DFCE",
    roof: "#D9C9B4",
    terra: "#A34E2C",
    brass: "#B08D4C",
  },
};

export function houseColors(
  night: boolean,
  blueprint: boolean,
  finish: FinishKey = "punjab"
): Record<MatKey, string> {
  if (blueprint) return BLUEPRINT_COLORS;
  if (night) return NIGHT_COLORS;
  return { ...DAY_COLORS, ...(FINISHES[finish] ?? {}) };
}
