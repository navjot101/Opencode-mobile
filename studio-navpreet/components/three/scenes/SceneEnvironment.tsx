"use client";

// ─── Scene environment ────────────────────────────────────────────────────────
// Gradient sky dome, ground, sun/moon, hemisphere + directional light and warm
// interior lamps. No shadows anywhere — the look is baked ambient. All moods
// (day / night / blueprint) are lerped in useFrame; while a transition is in
// flight the component self-invalidates so frameloop="demand" keeps rendering
// until the scene settles, then costs zero frames.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { skyMood } from "../lib/palette";
import { buildGrid } from "../lib/house";

const SKY_VERT = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  varying vec3 vPos;
  void main() {
    float h = clamp(vPos.y / 120.0, -1.0, 1.0);
    float t = smoothstep(-0.08, 0.55, h);
    gl_FragColor = vec4(mix(uBottom, uTop, t), 1.0);
  }
`;

const LAMPS: [number, number, number][] = [
  [-3, 2.6, 3.6], // living
  [-4, 2.5, 0], // verandah
  [0, 2.3, 0], // courtyard
  [-4, 2.6, -3.5], // bedroom
];

function colorMoving(current: THREE.Color, target: THREE.Color, k: number): boolean {
  const diff =
    Math.abs(current.r - target.r) +
    Math.abs(current.g - target.g) +
    Math.abs(current.b - target.b);
  if (diff < 0.004) {
    current.copy(target);
    return false;
  }
  current.lerp(target, k);
  return true;
}

export interface SceneEnvironmentProps {
  night: boolean;
  blueprint: boolean;
  lowEnd: boolean;
}

export default function SceneEnvironment({
  night,
  blueprint,
  lowEnd,
}: SceneEnvironmentProps) {
  const invalidate = useThree((s) => s.invalidate);

  const mood = useMemo(() => skyMood(night, blueprint), [night, blueprint]);
  const targets = useMemo(
    () => ({
      top: new THREE.Color(mood.top),
      bottom: new THREE.Color(mood.bottom),
      fog: new THREE.Color(mood.fog),
      ground: new THREE.Color(mood.ground),
      sun: new THREE.Color(mood.sunColor),
      hemiSky: new THREE.Color(mood.hemiSky),
      hemiGround: new THREE.Color(mood.hemiGround),
      sunPos: new THREE.Vector3(...mood.sunPos),
    }),
    [mood]
  );

  const skyMat = useRef<THREE.ShaderMaterial>(null);
  const groundMat = useRef<THREE.MeshLambertMaterial>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const sunBall = useRef<THREE.Mesh>(null);
  const sunBallMat = useRef<THREE.MeshBasicMaterial>(null);
  const lampRefs = useRef<(THREE.PointLight | null)[]>([]);
  const gridMat = useRef<THREE.LineBasicMaterial>(null);

  // One shared bulb material so all bulbs fade together.
  const bulbMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#FFD9A0",
        transparent: true,
        opacity: 0,
        fog: false,
      }),
    []
  );
  useEffect(() => () => bulbMat.dispose(), [bulbMat]);

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(skyMood(false, false).top) },
      uBottom: { value: new THREE.Color(skyMood(false, false).bottom) },
    }),
    []
  );

  const gridGeometry = useMemo(() => buildGrid(64, 32), []);
  useEffect(() => () => gridGeometry.dispose(), [gridGeometry]);

  const lamps = lowEnd ? LAMPS.slice(0, 2) : LAMPS;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const k = 1 - Math.exp(-3.5 * dt);
    let moving = false;

    if (skyMat.current) {
      moving = colorMoving(uniforms.uTop.value, targets.top, k) || moving;
      moving = colorMoving(uniforms.uBottom.value, targets.bottom, k) || moving;
    }
    if (groundMat.current)
      moving = colorMoving(groundMat.current.color, targets.ground, k) || moving;
    if (fogRef.current)
      moving = colorMoving(fogRef.current.color, targets.fog, k) || moving;
    if (hemiRef.current) {
      moving = colorMoving(hemiRef.current.color, targets.hemiSky, k) || moving;
      moving = colorMoving(hemiRef.current.groundColor, targets.hemiGround, k) || moving;
      hemiRef.current.intensity = THREE.MathUtils.damp(
        hemiRef.current.intensity, mood.hemiIntensity, 3.5, dt
      );
      if (Math.abs(hemiRef.current.intensity - mood.hemiIntensity) > 0.005) moving = true;
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity, mood.ambient, 3.5, dt
      );
      if (Math.abs(ambientRef.current.intensity - mood.ambient) > 0.005) moving = true;
    }
    if (sunRef.current) {
      moving = colorMoving(sunRef.current.color, targets.sun, k) || moving;
      sunRef.current.intensity = THREE.MathUtils.damp(
        sunRef.current.intensity, mood.sunIntensity, 3.5, dt
      );
      if (Math.abs(sunRef.current.intensity - mood.sunIntensity) > 0.005) moving = true;
      sunRef.current.position.lerp(targets.sunPos, k);
      if (sunRef.current.position.distanceToSquared(targets.sunPos) > 0.01) moving = true;
      if (sunBall.current) {
        sunBall.current.position.copy(sunRef.current.position).normalize().multiplyScalar(100);
      }
    }
    if (sunBallMat.current)
      moving = colorMoving(sunBallMat.current.color, targets.sun, k) || moving;

    for (const lamp of lampRefs.current) {
      if (!lamp) continue;
      lamp.intensity = THREE.MathUtils.damp(lamp.intensity, mood.lampIntensity, 3.5, dt);
      if (Math.abs(lamp.intensity - mood.lampIntensity) > 0.02) moving = true;
    }
    const targetBulbOpacity = mood.lampIntensity > 0 ? 1 : 0;
    bulbMat.opacity = THREE.MathUtils.damp(bulbMat.opacity, targetBulbOpacity, 3.5, dt);
    if (Math.abs(bulbMat.opacity - targetBulbOpacity) > 0.01) moving = true;
    if (gridMat.current) {
      const targetOpacity = blueprint ? 0.4 : 0;
      gridMat.current.opacity = THREE.MathUtils.damp(
        gridMat.current.opacity, targetOpacity, 3.5, dt
      );
      if (Math.abs(gridMat.current.opacity - targetOpacity) > 0.01) moving = true;
    }

    if (moving) invalidate();
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#EDE4D2", 45, 170]} />

      {/* gradient sky dome */}
      <mesh renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[120, lowEnd ? 16 : 24, lowEnd ? 10 : 14]} />
        <shaderMaterial
          ref={skyMat}
          uniforms={uniforms}
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* sun / moon disc */}
      <mesh ref={sunBall} position={[60, 78, 36]}>
        <sphereGeometry args={[2.4, 12, 8]} />
        <meshBasicMaterial ref={sunBallMat} color="#FFE9C4" fog={false} />
      </mesh>

      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[95, lowEnd ? 32 : 48]} />
        <meshLambertMaterial ref={groundMat} color="#D9CFBA" />
      </mesh>

      {/* blueprint grid, fades in with blueprint mode */}
      <lineSegments geometry={gridGeometry} position={[0, 0.02, 0]} dispose={null}>
        <lineBasicMaterial
          ref={gridMat}
          color="#3D6CB0"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>

      {/* baked-look lighting: hemisphere + ambient + one directional, no shadows */}
      <hemisphereLight ref={hemiRef} args={["#DCE8F2", "#C9B99A", 0.85]} />
      <ambientLight ref={ambientRef} intensity={0.22} />
      <directionalLight ref={sunRef} position={[20, 26, 12]} intensity={1.35} color="#FFE9C4" />

      {/* warm interior lamps, fade on at night */}
      {lamps.map((pos, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            lampRefs.current[i] = el;
          }}
          position={pos}
          color="#FFB870"
          intensity={0}
          distance={11}
          decay={1.8}
        />
      ))}
      {lamps.map((pos, i) => (
        <mesh key={`bulb-${i}`} position={pos}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <primitive object={bulbMat} attach="material" />
        </mesh>
      ))}
    </>
  );
}
