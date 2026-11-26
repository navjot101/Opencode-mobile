"use client";

// ─── Model viewer ─────────────────────────────────────────────────────────────
// One canvas, two modes. Orbit: damped controls, auto-rotate until touched.
// Walk: first-person WASD + pointer lock on desktop, virtual joystick + drag
// look on touch. Day/night, section cut, reset, fullscreen. Procedural demo
// house by default; uploaded .glb via url. Everything pauses offscreen.

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import DemoHouse from "./scenes/DemoHouse";
import SceneEnvironment from "./scenes/SceneEnvironment";
import GltfModel, { LoadingPing, ModelErrorBoundary } from "./scenes/GltfModel";
import WalkControls from "./controls/WalkControls";
import ViewerChrome, { type ViewerMode } from "./ui/ViewerChrome";
import Joystick from "./ui/Joystick";
import StaticHouseFallback from "./StaticHouseFallback";
import { useDeviceProfile, useSceneActivity, dprFor } from "./lib/device";
import {
  buildHouse,
  DEMO_SPAWN,
  ORBIT_HOME,
  ORBIT_TARGET,
} from "./lib/house";
import { FINISH_LABELS, type FinishKey } from "./lib/palette";
import Hotspots from "./scenes/Hotspots";
import { useBlueprint } from "@/components/shared/BlueprintProvider";

export interface ModelViewerProps {
  /** .glb/.gltf path; undefined = procedural demo house */
  url?: string;
  walkthrough?: boolean;
  className?: string;
}

/** Component inside Canvas that exposes a reset hook to the parent. */
function CameraRig({
  resetToken,
  mode,
}: {
  resetToken: number;
  mode: ViewerMode;
}) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    if (mode !== "orbit") return;
    camera.position.set(...ORBIT_HOME);
    camera.lookAt(...ORBIT_TARGET);
    invalidate();
  }, [resetToken, mode, camera, invalidate]);
  return null;
}

export default function ModelViewer({
  url,
  walkthrough = false,
  className,
}: ModelViewerProps) {
  const profile = useDeviceProfile();
  const { blueprint } = useBlueprint();
  const wrap = useRef<HTMLDivElement>(null);
  const active = useSceneActivity(wrap);

  const [mode, setMode] = useState<ViewerMode>(walkthrough ? "walk" : "orbit");
  const [night, setNight] = useState(false);
  const [section, setSection] = useState(0);
  const [finish, setFinish] = useState<FinishKey>("punjab");
  const controlsRef = useRef<any>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [loading, setLoading] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hint, setHint] = useState(true);

  const house = useMemo(() => buildHouse(), []);
  const clipPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 6.6),
    []
  );
  const move = useRef({ x: 0, y: 0 });
  const look = useRef({ dx: 0, dy: 0 });

  useEffect(() => setMode(walkthrough ? "walk" : "orbit"), [walkthrough]);
  useEffect(() => {
    const hintSeen = sessionStorage.getItem("snk-walk-hint");
    if (hintSeen) setHint(false);
  }, []);

  const onMode = (m: ViewerMode) => {
    setMode(m);
    if (m === "walk" && !sessionStorage.getItem("snk-walk-hint")) {
      setHint(true);
      sessionStorage.setItem("snk-walk-hint", "1");
    }
  };
  const onReset = () => setResetToken((n) => n + 1);
  const onFullscreen = () => {
    const el = wrap.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  useEffect(() => {
    const change = () => setFullscreen(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);

  const onLookMove = useCallback(
    (e: React.PointerEvent) => {
      if (mode !== "walk" || !profile.coarse) return;
      look.current.dx += e.movementX || 0;
      look.current.dy += e.movementY || 0;
    },
    [mode, profile.coarse]
  );

  if (!profile.webgl) {
    return (
      <StaticHouseFallback
        className={className}
        message="3D preview needs WebGL. Ask Navpreet for the video walkthrough instead."
      />
    );
  }

  const showModel = url && !modelFailed;

  return (
    <div
      ref={wrap}
      className={`relative overflow-hidden bg-ivory-soft bp-surface ${className ?? ""}`}
    >
      <Canvas
        dpr={dprFor(profile)}
        frameloop={active ? "always" : "never"}
        gl={{
          antialias: !profile.lowEnd,
          alpha: false,
          powerPreference: "low-power",
          localClippingEnabled: true,
        }}
        camera={{ position: ORBIT_HOME, fov: 42, near: 0.1, far: 300 }}
        onPointerMove={onLookMove}
        onCreated={({ gl }) => gl.setClearColor(new THREE.Color("#F2E9D8"))}
      >
        <Suspense fallback={<LoadingPing onLoading={setLoading} />}>
          <SceneEnvironment night={night} blueprint={blueprint} lowEnd={profile.lowEnd} />

          {showModel ? (
            <ModelErrorBoundary
              fallback={
                <DemoHouse
                  house={house}
                  night={night}
                  blueprint={blueprint}
                  section={section / 100}
                  clipPlane={clipPlane}
                  finish={finish}
                />
              }
              onError={() => setModelFailed(true)}
            >
              <GltfModel url={url} section={section / 100} clipPlane={clipPlane} />
            </ModelErrorBoundary>
          ) : (
            <DemoHouse
              house={house}
              night={night}
              blueprint={blueprint}
              section={section / 100}
              clipPlane={clipPlane}
              finish={finish}
            />
          )}

          {mode === "orbit" ? (
            <OrbitControls
              ref={controlsRef}
              target={ORBIT_TARGET}
              enableDamping
              dampingFactor={0.08}
              minDistance={6}
              maxDistance={40}
              maxPolarAngle={Math.PI / 2.05}
              autoRotate={!profile.reducedMotion}
              autoRotateSpeed={0.45}
              onStart={() => undefined}
            />
          ) : (
            <WalkControls
              touch={profile.coarse}
              colliders={house.colliders}
              walkBounds={house.walkBounds}
              reducedMotion={profile.reducedMotion || !active}
              move={move}
              look={look}
              spawn={DEMO_SPAWN}
              onLockChange={setLocked}
            />
          )}
          {mode === "orbit" && !showModel && (
            <Hotspots
              onJump={(cam, target) => {
                const c = controlsRef.current;
                if (!c) return;
                const controls = c;
                controls.target.set(...target);
                controls.object.position.set(...cam);
                controls.update();
              }}
            />
          )}
          <CameraRig resetToken={resetToken} mode={mode} />
        </Suspense>
      </Canvas>

      <ViewerChrome
        mode={mode}
        onMode={onMode}
        night={night}
        onToggleNight={() => setNight((n) => !n)}
        section={section}
        onSection={setSection}
        onReset={onReset}
        onFullscreen={onFullscreen}
        fullscreen={fullscreen}
      />

      {/* material / facade finish switcher (demo house) */}
      {!showModel && (
        <div
          className="absolute bottom-5 left-5 z-20 flex border border-ink/20 bg-ivory/85 backdrop-blur-sm bp-surface"
          role="group"
          aria-label="Material finish"
        >
          {(Object.keys(FINISH_LABELS) as FinishKey[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={finish === f}
              onClick={() => setFinish(f)}
              className={
                "min-h-11 px-3 text-[10px] uppercase tracking-widest2 transition-colors " +
                (finish === f
                  ? "bg-ink text-ivory bp-surface"
                  : "text-ink-mute hover:text-terra bp-mute")
              }
            >
              {FINISH_LABELS[f]}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-blueprint/40 text-xs uppercase tracking-widest2 text-white">
          Preparing model…
        </div>
      )}

      {mode === "walk" && profile.coarse && (
        <>
          <Joystick move={move} className="absolute bottom-5 left-5 z-20" />
          {hint && (
            <button
              type="button"
              onClick={() => setHint(false)}
              className="absolute inset-x-4 top-16 z-30 mx-auto max-w-sm border border-ink/20 bg-ivory/95 p-4 text-left text-sm bp-surface"
            >
              <strong className="bp-ink">Walk the house.</strong>{" "}
              <span className="bp-mute">
                Left stick to move. Drag anywhere to look around. Tap to dismiss.
              </span>
            </button>
          )}
        </>
      )}

      {mode === "walk" && !profile.coarse && !locked && (
        <button
          id="snk-walk-enter"
          type="button"
          className="absolute inset-0 z-30 grid place-items-center bg-ink/40 backdrop-blur-[2px] transition-colors hover:bg-ink/50"
        >
          <span className="border border-ivory/60 bg-ink/80 px-8 py-4 text-center text-ivory">
            <span className="block font-display text-2xl">Step inside</span>
            <span className="mt-1 block text-xs uppercase tracking-widest2 text-ivory/70">
              Click to walk · WASD to move · mouse to look · ESC to exit
            </span>
          </span>
        </button>
      )}

      {mode === "walk" && !profile.coarse && locked && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 bg-ink/70 px-3 py-1.5 text-[10px] uppercase tracking-widest2 text-ivory">
          WASD to walk · mouse to look · ESC to exit
        </div>
      )}

      <span className="sr-only">
        Interactive 3D architectural model with orbit and first-person walkthrough modes.
      </span>
    </div>
  );
}
