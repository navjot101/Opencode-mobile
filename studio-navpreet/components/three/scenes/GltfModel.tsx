"use client";

// ─── Uploaded model loader ────────────────────────────────────────────────────
// Loads a .glb/.gltf through drei's useGLTF (cached + suspense), normalises it
// to a 12 m footprint sitting on the ground, and wires every material into the
// shared section-cut plane. An error boundary falls back to the demo house so
// a broken upload never crashes the viewer.

import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { HOUSE_EXTENT } from "../lib/house";

export interface GltfModelProps {
  url: string;
  section: number;
  clipPlane: THREE.Plane;
}

export default function GltfModel({ url, section, clipPlane }: GltfModelProps) {
  const invalidate = useThree((s) => s.invalidate);
  const gltf = useGLTF(url);

  // Clone the scene so per-instance material edits never touch the cache.
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 12 / maxDim;
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    clone.updateMatrixWorld(true);
    return clone;
  }, [gltf]);

  // Cloned materials (disposed on unmount) wired to the clipping plane.
  const clonedMaterials = useMemo(() => {
    const list: THREE.Material[] = [];
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const source = mesh.material;
      const wire = (m: THREE.Material) => {
        const c = m.clone();
        c.clippingPlanes = [clipPlane];
        list.push(c);
        return c;
      };
      mesh.material = Array.isArray(source) ? source.map(wire) : wire(source);
    });
    return list;
  }, [model, clipPlane]);

  useEffect(() => {
    return () => {
      for (const m of clonedMaterials) m.dispose();
    };
  }, [clonedMaterials]);

  const sectionTarget = HOUSE_EXTENT - section * HOUSE_EXTENT * 2;
  const sectionRef = useRef(sectionTarget);
  sectionRef.current = sectionTarget;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const next = THREE.MathUtils.damp(clipPlane.constant, sectionRef.current, 6, dt);
    clipPlane.constant = next;
    if (Math.abs(next - sectionRef.current) > 0.005) invalidate();
  });

  return <primitive object={model} dispose={null} />;
}

/** Signals the HTML loading overlay while the GLTF suspenses. */
export function LoadingPing({ onLoading }: { onLoading: (v: boolean) => void }) {
  useEffect(() => {
    onLoading(true);
    return () => onLoading(false);
  }, [onLoading]);
  return null;
}

interface BoundaryProps {
  fallback: ReactNode;
  onError: () => void;
  children: ReactNode;
}

interface BoundaryState {
  failed: boolean;
}

/** Catches GLTF load/parse errors; renders the demo house instead. */
export class ModelErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
