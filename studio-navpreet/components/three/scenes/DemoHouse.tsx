"use client";

// ─── Procedural demo house renderer ───────────────────────────────────────────
// Renders the merged courtyard-house geometry (≤9 draw calls) with Lambert
// materials whose colors lerp between day / night / blueprint moods. A shared
// clipping plane drives the architectural section cut. Everything is disposed
// on unmount.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildMergedHouse, HOUSE_EXTENT, type HouseData } from "../lib/house";
import { houseColors, MAT_KEYS, type FinishKey, type MatKey } from "../lib/palette";

export interface DemoHouseProps {
  house: HouseData;
  night: boolean;
  blueprint: boolean;
  /** 0 = whole model, 1 = fully sliced */
  section: number;
  clipPlane: THREE.Plane;
  /** material/facade finish variant */
  finish?: FinishKey;
}

export default function DemoHouse({
  house,
  night,
  blueprint,
  section,
  clipPlane,
  finish = "punjab",
}: DemoHouseProps) {
  const invalidate = useThree((s) => s.invalidate);

  // Merged geometry per material — built once.
  const geometries = useMemo(() => buildMergedHouse(house.boxes), [house]);

  // One Lambert material per palette key; colors animated at runtime.
  const materials = useMemo(() => {
    const start = houseColors(false, false);
    const map = {} as Record<MatKey, THREE.MeshLambertMaterial>;
    for (const key of MAT_KEYS) {
      map[key] = new THREE.MeshLambertMaterial({
        color: start[key],
        clippingPlanes: [clipPlane],
      });
    }
    return map;
  }, [clipPlane]);

  const targets = useMemo(() => {
    const palette = houseColors(night, blueprint, finish);
    const map = {} as Record<MatKey, THREE.Color>;
    for (const key of MAT_KEYS) map[key] = new THREE.Color(palette[key]);
    return map;
  }, [night, blueprint, finish]);

  // Dispose geometry + materials on unmount.
  useEffect(() => {
    return () => {
      for (const key of MAT_KEYS) {
        geometries[key]?.dispose();
        materials[key].dispose();
      }
    };
  }, [geometries, materials]);

  const sectionTarget = HOUSE_EXTENT - section * HOUSE_EXTENT * 2;
  const sectionRef = useRef(sectionTarget);
  sectionRef.current = sectionTarget;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const k = 1 - Math.exp(-4 * dt);
    let moving = false;

    for (const key of MAT_KEYS) {
      const mat = materials[key];
      const target = targets[key];
      const c = mat.color;
      const diff =
        Math.abs(c.r - target.r) + Math.abs(c.g - target.g) + Math.abs(c.b - target.b);
      if (diff < 0.004) {
        c.copy(target);
      } else {
        c.lerp(target, k);
        moving = true;
      }
    }

    // Smoothly travel the section plane.
    const next = THREE.MathUtils.damp(clipPlane.constant, sectionRef.current, 6, dt);
    if (Math.abs(next - sectionRef.current) > 0.005) moving = true;
    clipPlane.constant = next;

    if (moving) invalidate();
  });

  return (
    <group>
      {MAT_KEYS.map((key) => {
        const geometry = geometries[key];
        if (!geometry) return null;
        return (
          <mesh
            key={key}
            geometry={geometry}
            material={materials[key]}
            dispose={null}
            castShadow={false}
            receiveShadow={false}
          />
        );
      })}
    </group>
  );
}
