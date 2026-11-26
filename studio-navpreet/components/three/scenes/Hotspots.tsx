"use client";

// ─── Floor-plan hotspots ──────────────────────────────────────────────────────
// Small clickable markers on the procedural demo house. Clicking one jumps the
// orbit camera to frame that space. Labels via drei <Html>, terra markers.

import { Html } from "@react-three/drei";
import * as THREE from "three";

interface Hotspot {
  label: string;
  /** marker world position */
  pos: [number, number, number];
  /** camera world position after jump */
  cam: [number, number, number];
  /** orbit target after jump */
  target: [number, number, number];
}

export const HOTSPOTS: Hotspot[] = [
  { label: "Courtyard", pos: [0, 0.6, 0], cam: [5, 4.5, 5], target: [0, 0.5, 0] },
  { label: "Living", pos: [-3.2, 0.8, 4.3], cam: [-3.2, 3, 8], target: [-3.2, 0.8, 4.3] },
  { label: "Kitchen", pos: [3.2, 0.8, -4.4], cam: [3.2, 3.5, -1.5], target: [3.2, 0.8, -4.4] },
  { label: "Bedroom", pos: [-4.2, 0.8, -3.5], cam: [-4.2, 3.5, -0.5], target: [-4.2, 0.8, -3.5] },
  { label: "Verandah", pos: [-4.2, 0.8, 0], cam: [-1, 3.5, 3], target: [-4.2, 0.8, 0] },
];

export default function Hotspots({
  onJump,
}: {
  onJump: (cam: [number, number, number], target: [number, number, number]) => void;
}) {
  return (
    <group>
      {HOTSPOTS.map((h) => (
        <group key={h.label} position={h.pos}>
          <mesh
            renderOrder={10}
            onClick={(e) => {
              e.stopPropagation();
              onJump(h.cam, h.target);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
            }}
          >
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshBasicMaterial color={new THREE.Color("#C4623A")} depthTest={false} transparent opacity={0.95} />
          </mesh>
          {/* invisible larger hit target */}
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              onJump(h.cam, h.target);
            }}
          >
            <sphereGeometry args={[0.5, 12, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <Html center distanceFactor={9} style={{ pointerEvents: "none" }} position={[0, 0.5, 0]}>
            <span
              style={{
                background: "rgba(28,27,24,0.82)",
                color: "#F5F1E8",
                fontSize: "10px",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                padding: "3px 8px",
                whiteSpace: "nowrap",
                borderRadius: 2,
              }}
            >
              {h.label}
            </span>
          </Html>
        </group>
      ))}
    </group>
  );
}
