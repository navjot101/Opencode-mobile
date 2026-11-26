"use client";

// ─── Hero wireframe ───────────────────────────────────────────────────────────
// A live Three.js wireframe courtyard house that assembles itself beam by beam
// on load, rotates slowly, leans toward the pointer, and lets the camera drift
// through as the hero scrolls away. Pure lines + one grid — extremely cheap.
// Full static SVG fallback for reduced motion / no WebGL.

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  buildHouse,
  buildWireStages,
  buildGrid,
  ORBIT_TARGET,
} from "./lib/house";
import { useDeviceProfile, useSceneActivity, dprFor } from "./lib/device";
import StaticHouseFallback from "./StaticHouseFallback";

export interface HeroSceneProps {
  /** 0..1 scroll progress driving a subtle camera fly-through. */
  progress?: number;
  className?: string;
}

const STAGE_COUNT = 5;

function WireHouse({ progress }: { progress: number }) {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const house = useMemo(() => buildHouse(), []);
  const stages = useMemo(() => buildWireStages(house.boxes), [house]);
  const grid = useMemo(() => buildGrid(40, 20), []);

  const materials = useMemo(
    () =>
      stages.map(
        (_, i) =>
          new THREE.LineBasicMaterial({
            color: i === STAGE_COUNT - 1 ? "#C4623A" : i % 2 ? "#B08D4C" : "#1C1B18",
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
      ),
    [stages]
  );
  const gridMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#B08D4C",
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    []
  );

  useEffect(
    () => () => {
      for (const s of stages) s.geometry.dispose();
      for (const m of materials) m.dispose();
      grid.dispose();
      gridMat.dispose();
    },
    [stages, materials, grid, gridMat]
  );

  const pointer = useRef({ x: 0, y: 0 });
  const start = useRef<number | null>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;
    const age = t - start.current;

    // Staggered draw-in: each stage fades up over ~0.5s, one after another.
    stages.forEach((_, i) => {
      const target = age > 0.35 + i * 0.32 ? (i === STAGE_COUNT - 1 ? 0.75 : 0.42) : 0;
      const mat = materials[i];
      mat.opacity = THREE.MathUtils.damp(mat.opacity, target, 3.5, dt);
      if (Math.abs(mat.opacity - target) < 0.01) mat.opacity = target;
    });

    if (group.current) {
      const p = Math.min(1, Math.max(0, progress || 0));
      group.current.rotation.y = THREE.MathUtils.damp(
        group.current.rotation.y,
        -0.45 + Math.sin(t * 0.12) * 0.16 + pointer.current.x * 0.12 + p * 0.5,
        2,
        dt
      );
      group.current.rotation.x = THREE.MathUtils.damp(
        group.current.rotation.x,
        pointer.current.y * 0.05 - p * 0.08,
        2,
        dt
      );
    }

    // Camera drifts back and up slightly as the page scrolls (the fly-through).
    const p = Math.min(1, Math.max(0, progress || 0));
    camera.position.x = THREE.MathUtils.damp(camera.position.x, 14 - p * 3, 2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 9.5 + p * 2.5, 2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 16 - p * 4, 2, dt);
    camera.lookAt(...ORBIT_TARGET);
  });

  return (
    <group ref={group} position={[0, -1.2, 0]}>
      {stages.map((stage, i) => (
        <lineSegments key={i} geometry={stage.geometry} material={materials[i]} dispose={null} />
      ))}
      <lineSegments geometry={grid} material={gridMat} position={[0, -1.85, 0]} dispose={null} />
    </group>
  );
}

export default function HeroScene({ progress = 0, className }: HeroSceneProps) {
  const profile = useDeviceProfile();
  const wrap = useRef<HTMLDivElement>(null);
  const active = useSceneActivity(wrap);

  if (!profile.webgl || profile.reducedMotion) {
    return (
      <StaticHouseFallback
        variant="hero"
        className={className}
        message={undefined}
      />
    );
  }

  return (
    <div ref={wrap} className={className} aria-hidden>
      <Canvas
        dpr={dprFor(profile)}
        frameloop={active ? "always" : "never"}
        gl={{ antialias: !profile.lowEnd, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [14, 9.5, 16], fov: 38, near: 0.1, far: 200 }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color("#000000"), 0);
        }}
      >
        <Suspense fallback={null}>
          <WireHouse progress={progress} />
        </Suspense>
      </Canvas>
    </div>
  );
}
