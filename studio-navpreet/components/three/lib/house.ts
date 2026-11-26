// ─── Procedural Punjab courtyard house ────────────────────────────────────────
// A believable single-storey house around an open-to-sky courtyard, described
// as ~200 boxes (a few KB of data, zero downloads). Boxes are merged into one
// geometry per material (≤9 draw calls) and into staged edge geometry for the
// hero wireframe. The same spec feeds AABB collision for the walkthrough.
//
// Plan (metres, y-up, origin at courtyard centre):
//   footprint 12 × 10 · walls h3 · courtyard 4 × 4 open to sky
//   north: bedroom (west) + kitchen (east) · south: living
//   west: verandah colonnade · east: dining · brick jaali on west facade

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MatKey } from "./palette";

export interface BoxSpec {
  /** centre */
  p: [number, number, number];
  /** size */
  s: [number, number, number];
  m: MatKey;
  /** blocks first-person movement (XZ AABB) */
  collide?: boolean;
  /** hero assembly stage 0..4 */
  stage: number;
  /** collider-only, never rendered (e.g. behind jaali lattice) */
  hidden?: boolean;
}

export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface HouseData {
  boxes: BoxSpec[];
  colliders: Collider[];
  walkBounds: Collider;
}

const T = 0.25; // wall thickness
const H = 3; // wall height

interface Opening {
  center: number;
  width: number;
  bottom: number;
  top: number;
}

function seg(
  axis: "x" | "z",
  at: number,
  a: number,
  b: number,
  y0: number,
  y1: number,
  m: MatKey,
  stage: number,
  collide: boolean,
  thickness = T
): BoxSpec | null {
  const len = b - a;
  if (len < 0.01 || y1 - y0 < 0.01) return null;
  const mid = (a + b) / 2;
  const cy = (y0 + y1) / 2;
  const h = y1 - y0;
  return axis === "x"
    ? { p: [mid, cy, at], s: [len, h, thickness], m, stage, collide }
    : { p: [at, cy, mid], s: [thickness, h, len], m, stage, collide };
}

/** Compose a wall run from solid segments + sills + lintels around openings. */
function wallRun(opts: {
  axis: "x" | "z";
  at: number;
  from: number;
  to: number;
  base?: number;
  height?: number;
  thickness?: number;
  m?: MatKey;
  stage: number;
  collide?: boolean;
  openings?: Opening[];
}): BoxSpec[] {
  const {
    axis,
    at,
    from,
    to,
    base = 0,
    height = H,
    thickness = T,
    m = "wall",
    stage,
    collide = true,
    openings = [],
  } = opts;
  const out: BoxSpec[] = [];
  const top = base + height;
  const sorted = [...openings].sort((a, b) => a.center - b.center);
  let cursor = from;

  const push = (b: BoxSpec | null) => {
    if (b) out.push(b);
  };

  for (const op of sorted) {
    const left = op.center - op.width / 2;
    const right = op.center + op.width / 2;
    push(seg(axis, at, cursor, left, base, top, m, stage, collide, thickness));
    // sill below the opening blocks walking; lintel above head height does not
    if (op.bottom > base)
      push(seg(axis, at, left, right, base, op.bottom, m, stage, collide, thickness));
    if (op.top < top)
      push(seg(axis, at, left, right, op.top, top, m, stage, false, thickness));
    cursor = right;
  }
  push(seg(axis, at, cursor, to, base, top, m, stage, collide, thickness));
  return out;
}

/** Brick jaali: a lattice of thin terracotta bars inside an opening. */
function jaali(opts: {
  axis: "x" | "z";
  at: number;
  from: number;
  to: number;
  bottom: number;
  top: number;
  step?: number;
  stage: number;
}): BoxSpec[] {
  const { axis, at, from, to, bottom, top, step = 0.3, stage } = opts;
  const out: BoxSpec[] = [];
  const h = top - bottom;
  const len = to - from;
  // one invisible collider behind the lattice
  out.push({
    p:
      axis === "x"
        ? [(from + to) / 2, (bottom + top) / 2, at]
        : [at, (bottom + top) / 2, (from + to) / 2],
    s: axis === "x" ? [len, h, 0.15] : [0.15, h, len],
    m: "terra",
    stage,
    collide: true,
    hidden: true,
  });
  const nV = Math.max(2, Math.round(len / step));
  for (let i = 0; i <= nV; i++) {
    const c = from + (len * i) / nV;
    out.push({
      p: axis === "x" ? [c, (bottom + top) / 2, at] : [at, (bottom + top) / 2, c],
      s: axis === "x" ? [0.07, h, 0.09] : [0.09, h, 0.07],
      m: "terra",
      stage,
    });
  }
  const nH = Math.max(2, Math.round(h / step));
  for (let j = 0; j <= nH; j++) {
    const y = bottom + (h * j) / nH;
    out.push({
      p: axis === "x" ? [(from + to) / 2, y, at] : [at, y, (from + to) / 2],
      s: axis === "x" ? [len, 0.07, 0.09] : [0.09, 0.07, len],
      m: "terra",
      stage,
    });
  }
  return out;
}

function box(
  p: [number, number, number],
  s: [number, number, number],
  m: MatKey,
  stage: number,
  collide = false
): BoxSpec {
  return { p, s, m, stage, collide };
}

/** Build the full house spec. Deterministic — same house every load. */
export function buildHouse(): HouseData {
  const boxes: BoxSpec[] = [];
  const add = (...b: (BoxSpec | BoxSpec[] | null)[]) => {
    for (const item of b) {
      if (!item) continue;
      if (Array.isArray(item)) boxes.push(...item);
      else boxes.push(item);
    }
  };

  // ── stage 0 · site & floors ────────────────────────────────────────────────
  add(
    box([0, -0.06, 0], [12.5, 0.12, 10.5], "floor", 0), // interior slab
    box([0, -0.06, 0], [4, 0.16, 4], "court", 0), // courtyard stone
    box([-3, 0, 6.9], [1.7, 0.06, 3.6], "floor", 0) // entry path
  );

  // ── stage 1 · perimeter walls, jaali, compound, stair ─────────────────────
  add(
    wallRun({
      axis: "x",
      at: 5,
      from: -6,
      to: 6,
      stage: 1,
      openings: [
        { center: -3, width: 1.3, bottom: 0, top: 2.3 }, // main door
        { center: 3, width: 1.8, bottom: 0.9, top: 2.2 }, // living window
      ],
    }),
    wallRun({
      axis: "x",
      at: -5,
      from: -6,
      to: 6,
      stage: 1,
      openings: [
        { center: -3, width: 1.5, bottom: 0.9, top: 2.2 },
        { center: 3, width: 1.2, bottom: 1.1, top: 2.2 },
      ],
    }),
    wallRun({
      axis: "z",
      at: -6,
      from: -5,
      to: 5,
      stage: 1,
      openings: [
        { center: -3.5, width: 1.2, bottom: 0.9, top: 2.2 },
        { center: 0, width: 3, bottom: 0.8, top: 2.4 }, // jaali opening
        { center: 3.5, width: 1.2, bottom: 0.9, top: 2.2 },
      ],
    }),
    wallRun({
      axis: "z",
      at: 6,
      from: -5,
      to: 5,
      stage: 1,
      openings: [
        { center: -3.5, width: 1.2, bottom: 0.9, top: 2.2 },
        { center: 0, width: 1.6, bottom: 0.9, top: 2.2 },
      ],
    }),
    jaali({ axis: "z", at: -6, from: -1.5, to: 1.5, bottom: 0.8, top: 2.4, stage: 1 })
  );

  // external stair to the roof (east side)
  for (let i = 0; i < 10; i++) {
    const h = 0.3 * (i + 1);
    add(box([6.85, h / 2, 4.8 - i * 0.33], [1.1, h, 0.33], "floor", 1, true));
  }

  // low compound wall with a gate on the entry path
  add(
    wallRun({
      axis: "x",
      at: 8.5,
      from: -9.5,
      to: 9.5,
      height: 1.1,
      thickness: 0.2,
      stage: 1,
      openings: [{ center: -3, width: 1.8, bottom: 0, top: 1.1 }],
    }),
    wallRun({ axis: "x", at: -8.5, from: -9.5, to: 9.5, height: 1.1, thickness: 0.2, stage: 1 }),
    wallRun({ axis: "z", at: -9.5, from: -8.5, to: 8.5, height: 1.1, thickness: 0.2, stage: 1 }),
    wallRun({ axis: "z", at: 9.5, from: -8.5, to: 8.5, height: 1.1, thickness: 0.2, stage: 1 })
  );

  // ── stage 2 · interior partitions + verandah colonnade ────────────────────
  add(
    wallRun({
      axis: "x",
      at: -2,
      from: -6,
      to: 6,
      stage: 2,
      openings: [
        { center: -4, width: 1, bottom: 0, top: 2.2 },
        { center: -1, width: 0.95, bottom: 0, top: 2.2 },
        { center: 1, width: 0.95, bottom: 0, top: 2.2 },
        { center: 4, width: 1, bottom: 0, top: 2.2 },
      ],
    }),
    wallRun({
      axis: "x",
      at: 2,
      from: -6,
      to: 6,
      stage: 2,
      openings: [
        { center: -4, width: 1, bottom: 0, top: 2.2 },
        { center: 0, width: 2.2, bottom: 0, top: 2.4 }, // courtyard → living
        { center: 4, width: 1, bottom: 0, top: 2.2 },
      ],
    }),
    wallRun({
      axis: "z",
      at: 0,
      from: -5,
      to: -2,
      stage: 2,
      openings: [{ center: -3.5, width: 1, bottom: 0, top: 2.2 }],
    }),
    wallRun({
      axis: "z",
      at: 2,
      from: -2,
      to: 2,
      stage: 2,
      openings: [
        { center: -1.4, width: 0.7, bottom: 1, top: 2.1 },
        { center: 0, width: 1.2, bottom: 0, top: 2.2 },
        { center: 1.4, width: 0.7, bottom: 1, top: 2.1 },
      ],
    }),
    jaali({ axis: "z", at: 2, from: -1.75, to: -1.05, bottom: 1, top: 2.1, step: 0.24, stage: 2 }),
    jaali({ axis: "z", at: 2, from: 1.05, to: 1.75, bottom: 1, top: 2.1, step: 0.24, stage: 2 })
  );

  // verandah colonnade (courtyard west edge, open)
  for (const z of [-2, -0.667, 0.667, 2]) {
    add(box([-2, 1.5, z], [0.22, 3, 0.22], "terra", 2, true));
  }
  add(box([-2, 2.825, 0], [0.3, 0.35, 4.5], "wall", 2));

  // ── stage 3 · roof slabs + parapets ───────────────────────────────────────
  add(
    box([0, 3.09, -3.65], [12.6, 0.18, 3.3], "roof", 3),
    box([0, 3.09, 3.65], [12.6, 0.18, 3.3], "roof", 3),
    box([-4.15, 3.09, 0], [4.3, 0.18, 4], "roof", 3),
    box([4.15, 3.09, 0], [4.3, 0.18, 4], "roof", 3),
    // perimeter parapet
    wallRun({ axis: "x", at: 5.225, from: -6.3, to: 6.3, base: 3.18, height: 0.55, thickness: 0.15, stage: 3, collide: false }),
    wallRun({ axis: "x", at: -5.225, from: -6.3, to: 6.3, base: 3.18, height: 0.55, thickness: 0.15, stage: 3, collide: false }),
    wallRun({ axis: "z", at: 6.225, from: -5.3, to: 5.3, base: 3.18, height: 0.55, thickness: 0.15, stage: 3, collide: false }),
    wallRun({ axis: "z", at: -6.225, from: -5.3, to: 5.3, base: 3.18, height: 0.55, thickness: 0.15, stage: 3, collide: false }),
    // terracotta coping
    box([0, 3.76, 5.225], [12.75, 0.06, 0.24], "terra", 3),
    box([0, 3.76, -5.225], [12.75, 0.06, 0.24], "terra", 3),
    box([6.225, 3.76, 0], [0.24, 0.06, 10.75], "terra", 3),
    box([-6.225, 3.76, 0], [0.24, 0.06, 10.75], "terra", 3),
    // courtyard parapet
    wallRun({ axis: "x", at: 2, from: -2, to: 2, base: 3.18, height: 0.5, thickness: 0.12, stage: 3, collide: false }),
    wallRun({ axis: "x", at: -2, from: -2, to: 2, base: 3.18, height: 0.5, thickness: 0.12, stage: 3, collide: false }),
    wallRun({ axis: "z", at: 2, from: -2, to: 2, base: 3.18, height: 0.5, thickness: 0.12, stage: 3, collide: false }),
    wallRun({ axis: "z", at: -2, from: -2, to: 2, base: 3.18, height: 0.5, thickness: 0.12, stage: 3, collide: false })
  );

  // ── stage 4 · furniture, courtyard life, porch, trees ─────────────────────
  add(
    // living (south)
    box([-3.2, 0.21, 4.25], [2.4, 0.42, 0.95], "terra", 4, true), // sofa seat
    box([-3.2, 0.68, 4.66], [2.4, 0.55, 0.2], "terra", 4), // sofa back
    box([-4.42, 0.5, 4.25], [0.24, 0.28, 0.95], "terra", 4),
    box([-1.98, 0.5, 4.25], [0.24, 0.28, 0.95], "terra", 4),
    box([-3.2, 0.37, 3.15], [1.1, 0.07, 0.6], "wood", 4), // coffee table
    box([-3.2, 0.17, 3.15], [0.7, 0.34, 0.4], "wood", 4, true),
    box([3.6, 0.25, 4.6], [1.8, 0.5, 0.42], "wood", 4, true), // console
    box([3.6, 1.05, 4.72], [1.4, 0.8, 0.06], "dark", 4), // tv
    box([1.6, 0.24, 3.3], [0.6, 0.48, 0.6], "terra", 4, true), // accent chair
    // bedroom (north-west)
    box([-4.2, 0.16, -3.55], [1.7, 0.32, 2.1], "wood", 4, true), // bed
    box([-4.2, 0.41, -3.55], [1.6, 0.18, 2.0], "wall", 4), // mattress
    box([-4.2, 0.65, -4.66], [1.7, 0.9, 0.12], "wood", 4, true), // headboard
    box([-4.2, 0.53, -2.85], [1.6, 0.06, 0.55], "brass", 4), // throw
    box([-3.15, 0.22, -4.5], [0.45, 0.44, 0.45], "wood", 4, true),
    box([-1.1, 1.1, -4.62], [1.8, 2.2, 0.6], "wood", 4, true), // wardrobe
    // kitchen (north-east)
    box([3.2, 0.45, -4.55], [4.4, 0.9, 0.65], "wall", 4, true), // counter
    box([3.2, 0.93, -4.55], [4.4, 0.06, 0.7], "dark", 4),
    box([5.55, 0.45, -3.1], [0.65, 0.9, 2.3], "wall", 4, true),
    box([5.55, 0.93, -3.1], [0.7, 0.06, 2.3], "dark", 4),
    box([2.6, 2.25, -4.78], [3, 0.7, 0.35], "wood", 4), // upper cabinets
    box([0.65, 0.9, -4.5], [0.7, 1.8, 0.7], "brass", 4, true), // fridge
    // dining (east)
    box([4, 0.74, 0], [1.7, 0.07, 1.0], "wood", 4),
    box([4, 0.35, 0], [0.9, 0.7, 0.5], "wood", 4, true),
    box([3.3, 0.225, 0.85], [0.35, 0.45, 0.35], "terra", 4, true),
    box([3.3, 0.225, -0.85], [0.35, 0.45, 0.35], "terra", 4, true),
    box([4.7, 0.225, 0.85], [0.35, 0.45, 0.35], "terra", 4, true),
    box([4.7, 0.225, -0.85], [0.35, 0.45, 0.35], "terra", 4, true),
    // verandah (west)
    box([-5.35, 0.18, 0], [0.95, 0.36, 2.0], "wood", 4, true), // daybed
    box([-5.35, 0.41, 0], [0.9, 0.1, 1.9], "wall", 4),
    box([-4.2, 0.2, 0], [0.5, 0.4, 0.5], "brass", 4, true),
    box([-3.3, 0.18, 0.95], [0.45, 0.36, 0.45], "terra", 4, true),
    box([-3.3, 0.18, -0.95], [0.45, 0.36, 0.45], "terra", 4, true),
    // courtyard · tulsi chowk + planters
    box([0, 0.27, 0], [0.9, 0.5, 0.9], "terra", 4, true),
    box([0, 0.69, 0], [0.6, 0.34, 0.6], "terra", 4),
    box([0, 1.05, 0], [0.42, 0.42, 0.42], "leaf", 4),
    box([1.55, 0.24, -1.55], [0.5, 0.44, 0.5], "terra", 4, true),
    box([1.55, 0.62, -1.55], [0.4, 0.36, 0.4], "leaf", 4),
    box([-1.55, 0.24, 1.55], [0.5, 0.44, 0.5], "terra", 4, true),
    box([-1.55, 0.62, 1.55], [0.4, 0.36, 0.4], "leaf", 4),
    // entry porch
    box([-3, 2.5, 5.75], [2.1, 0.12, 1.3], "roof", 4),
    box([-3.9, 1.25, 6.25], [0.12, 2.5, 0.12], "brass", 4, true),
    box([-2.1, 1.25, 6.25], [0.12, 2.5, 0.12], "brass", 4, true),
    // compound trees
    box([8, 1.1, 7], [0.24, 2.2, 0.24], "wood", 4, true),
    box([8, 2.7, 7], [1.7, 1.5, 1.7], "leaf", 4),
    box([8, 3.6, 7], [1.1, 0.9, 1.1], "leaf", 4),
    box([-8, 1.1, -7], [0.24, 2.2, 0.24], "wood", 4, true),
    box([-8, 2.7, -7], [1.7, 1.5, 1.7], "leaf", 4),
    box([-8, 3.6, -7], [1.1, 0.9, 1.1], "leaf", 4)
  );

  // ── collision ──────────────────────────────────────────────────────────────
  const colliders: Collider[] = [];
  for (const b of boxes) {
    if (!b.collide) continue;
    const bottom = b.p[1] - b.s[1] / 2;
    const top = b.p[1] + b.s[1] / 2;
    if (bottom > 1.75 || top < 0.02) continue; // lintels etc. overhead
    colliders.push({
      minX: b.p[0] - b.s[0] / 2,
      maxX: b.p[0] + b.s[0] / 2,
      minZ: b.p[2] - b.s[2] / 2,
      maxZ: b.p[2] + b.s[2] / 2,
    });
  }

  return {
    boxes,
    colliders,
    walkBounds: { minX: -15, maxX: 15, minZ: -15, maxZ: 15 },
  };
}

// ─── Geometry builders ────────────────────────────────────────────────────────

/** One merged geometry per material — the whole house in ≤9 draw calls. */
export function buildMergedHouse(
  boxes: BoxSpec[]
): Partial<Record<MatKey, THREE.BufferGeometry>> {
  const groups = new Map<MatKey, THREE.BufferGeometry[]>();
  for (const b of boxes) {
    if (b.hidden) continue;
    const g = new THREE.BoxGeometry(b.s[0], b.s[1], b.s[2]);
    g.translate(b.p[0], b.p[1], b.p[2]);
    const list = groups.get(b.m);
    if (list) list.push(g);
    else groups.set(b.m, [g]);
  }
  const out: Partial<Record<MatKey, THREE.BufferGeometry>> = {};
  for (const [key, geoms] of groups) {
    const merged = mergeGeometries(geoms, false);
    for (const g of geoms) g.dispose();
    if (merged) {
      merged.computeBoundingSphere();
      out[key] = merged;
    }
  }
  return out;
}

export interface WireStage {
  geometry: THREE.BufferGeometry;
  vertexCount: number;
}

/** Merged edge geometry per assembly stage, for the hero draw-in animation. */
export function buildWireStages(boxes: BoxSpec[]): WireStage[] {
  const groups = new Map<number, THREE.BufferGeometry[]>();
  for (const b of boxes) {
    if (b.hidden) continue;
    const g = new THREE.BoxGeometry(b.s[0], b.s[1], b.s[2]);
    g.translate(b.p[0], b.p[1], b.p[2]);
    const edges = new THREE.EdgesGeometry(g, 30);
    g.dispose();
    const list = groups.get(b.stage);
    if (list) list.push(edges);
    else groups.set(b.stage, [edges]);
  }
  const stages: WireStage[] = [];
  for (const stage of [...groups.keys()].sort((a, b) => a - b)) {
    const geoms = groups.get(stage)!;
    const merged = mergeGeometries(geoms, false);
    for (const g of geoms) g.dispose();
    if (merged) {
      stages.push({
        geometry: merged,
        vertexCount: merged.getAttribute("position").count,
      });
    }
  }
  return stages;
}

/** Flat grid lines (single color, lerps with blueprint mode). */
export function buildGrid(size: number, divisions: number): THREE.BufferGeometry {
  const half = size / 2;
  const step = size / divisions;
  const pts: number[] = [];
  for (let i = 0; i <= divisions; i++) {
    const v = -half + i * step;
    pts.push(-half, 0, v, half, 0, v);
    pts.push(v, 0, -half, v, 0, half);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

// ─── Shared constants ─────────────────────────────────────────────────────────

/** First-person spawn: living room, facing the courtyard opening. */
export const DEMO_SPAWN = { x: 0, z: 3.9, yaw: 0 };
export const EYE_HEIGHT = 1.6;
export const WALK_SPEED = 3;
export const PLAYER_RADIUS = 0.3;
/** Half-extent used for the section-cut plane travel. */
export const HOUSE_EXTENT = 6.6;
export const ORBIT_TARGET: [number, number, number] = [0, 1.2, 0];
export const ORBIT_HOME: [number, number, number] = [14, 9.5, 16];
