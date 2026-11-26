"use client";

// ─── First-person walkthrough ─────────────────────────────────────────────────
// Desktop: drei PointerLockControls (click the enter overlay to lock, ESC to
// exit) + WASD / arrows. Touch: hand-rolled joystick vector + look deltas fed
// through refs (no re-renders). Movement is damped, ~3 m/s at eye height 1.6 m,
// with axis-separated AABB collision against the wall list and a subtle
// head-bob (disabled for reduced motion).

import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import * as THREE from "three";
import {
  EYE_HEIGHT,
  PLAYER_RADIUS,
  WALK_SPEED,
  type Collider,
} from "../lib/house";

export interface WalkControlsProps {
  touch: boolean;
  colliders: Collider[];
  walkBounds: Collider;
  reducedMotion: boolean;
  /** joystick vector, x/y in [-1, 1], y+ = forward */
  move: RefObject<{ x: number; y: number }>;
  /** accumulated touch look deltas in px, consumed each frame */
  look: RefObject<{ dx: number; dy: number }>;
  spawn: { x: number; z: number; yaw: number };
  onLockChange: (locked: boolean) => void;
}

const UP = new THREE.Vector3(0, 1, 0);

export default function WalkControls({
  touch,
  colliders,
  walkBounds,
  reducedMotion,
  move,
  look,
  spawn,
  onLockChange,
}: WalkControlsProps) {
  const camera = useThree((s) => s.camera);

  const keys = useRef<Set<string>>(new Set());
  const lockedRef = useRef(false);
  const yaw = useRef(spawn.yaw);
  const pitch = useRef(0);
  const vel = useRef({ x: 0, z: 0 });
  const bobPhase = useRef(0);
  const bobAmp = useRef(0);
  const saved = useRef<{ pos: THREE.Vector3; quat: THREE.Quaternion } | null>(null);

  const fwd = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());

  // Spawn on mount; restore the orbit camera on unmount.
  useEffect(() => {
    saved.current = {
      pos: camera.position.clone(),
      quat: camera.quaternion.clone(),
    };
    camera.rotation.order = "YXZ";
    camera.position.set(spawn.x, EYE_HEIGHT, spawn.z);
    camera.rotation.set(0, spawn.yaw, 0);
    yaw.current = spawn.yaw;
    pitch.current = 0;

    return () => {
      if (document.pointerLockElement) document.exitPointerLock();
      if (saved.current) {
        camera.position.copy(saved.current.pos);
        camera.quaternion.copy(saved.current.quat);
      }
      camera.rotation.order = "XYZ";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  // Keyboard state.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code) &&
        (lockedRef.current || touch)
      ) {
        e.preventDefault();
      }
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [touch]);

  const blocked = (x: number, z: number): boolean => {
    const r = PLAYER_RADIUS;
    for (const c of colliders) {
      if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r)
        return true;
    }
    return false;
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);

    // Touch look.
    if (touch && look.current) {
      yaw.current -= look.current.dx * 0.0045;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current - look.current.dy * 0.0045,
        -1.25,
        1.25
      );
      look.current.dx = 0;
      look.current.dy = 0;
      camera.rotation.set(pitch.current, yaw.current, 0);
    }

    // Input: keyboard (only while locked on desktop) + joystick.
    const k = keys.current;
    const active = touch || lockedRef.current;
    let ix = 0;
    let iy = 0;
    if (active) {
      ix =
        (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) -
        (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
      iy =
        (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) -
        (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    }
    if (move.current) {
      ix += move.current.x;
      iy += move.current.y;
    }
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    // Camera-relative planar direction.
    camera.getWorldDirection(fwd.current);
    fwd.current.y = 0;
    if (fwd.current.lengthSq() < 1e-6) fwd.current.set(0, 0, -1);
    fwd.current.normalize();
    right.current.crossVectors(fwd.current, UP).normalize();

    const tx = (fwd.current.x * iy + right.current.x * ix) * WALK_SPEED;
    const tz = (fwd.current.z * iy + right.current.z * ix) * WALK_SPEED;
    vel.current.x = THREE.MathUtils.damp(vel.current.x, tx, 8, dt);
    vel.current.z = THREE.MathUtils.damp(vel.current.z, tz, 8, dt);

    // Axis-separated collision resolution.
    const pos = camera.position;
    let newX = pos.x + vel.current.x * dt;
    if (blocked(newX, pos.z)) {
      newX = pos.x;
      vel.current.x = 0;
    }
    let newZ = pos.z + vel.current.z * dt;
    if (blocked(newX, newZ)) {
      newZ = pos.z;
      vel.current.z = 0;
    }
    const r = PLAYER_RADIUS;
    newX = THREE.MathUtils.clamp(newX, walkBounds.minX + r, walkBounds.maxX - r);
    newZ = THREE.MathUtils.clamp(newZ, walkBounds.minZ + r, walkBounds.maxZ - r);

    // Subtle head-bob.
    const speed = Math.hypot(vel.current.x, vel.current.z);
    if (speed > 0.3 && !reducedMotion) {
      bobPhase.current += dt * speed * 2.3;
      bobAmp.current = THREE.MathUtils.damp(bobAmp.current, 0.03, 6, dt);
    } else {
      bobAmp.current = THREE.MathUtils.damp(bobAmp.current, 0, 10, dt);
    }
    const bob = Math.sin(bobPhase.current) * bobAmp.current * Math.min(1, speed / WALK_SPEED);

    pos.set(newX, EYE_HEIGHT + bob, newZ);
  });

  if (touch) return null;

  return (
    <PointerLockControls
      selector="#snk-walk-enter"
      onLock={() => {
        lockedRef.current = true;
        onLockChange(true);
      }}
      onUnlock={() => {
        lockedRef.current = false;
        keys.current.clear();
        onLockChange(false);
      }}
    />
  );
}
