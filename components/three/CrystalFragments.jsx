"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/**
 * Creates an asymmetric elongated faceted crystal shard geometry.
 */
function createCrystalShardGeometry() {
  const geom = new THREE.OctahedronGeometry(0.11, 0);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Elongate top and taper bottom into an alien crystalline prism
    const yScale = y > 0 ? 2.4 : 1.55;
    const radialScale = y === 0 ? 0.88 : 1.0;
    pos.setXYZ(i, x * radialScale, y * yScale, z * radialScale * 0.78);
  }
  geom.computeVertexNormals();
  return geom;
}

export default function CrystalFragments({
  tier = "high",
  reducedMotion = false,
  pointerRef,
  pulseSignalRef,
}) {
  const meshRef = useRef(null);
  const count = tier === "low" ? 18 : 34;

  const { geometry, material } = useMemo(() => {
    const geom = createCrystalShardGeometry();
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e0f2fe"),
      emissive: new THREE.Color("#4c1d95"),
      emissiveIntensity: 0.45,
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.9,
      iridescenceIOR: 1.5,
      transparent: true,
      opacity: 0.88,
      flatShading: true,
      envMapIntensity: 2.1,
    });
    return { geometry: geom, material: mat };
  }, []);

  // Deterministic pseudo-random orbital parameters for each crystal shard
  const shards = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 1.61803398875;
      const frac = (v) => v - Math.floor(v);
      const radius = 1.62 + frac(seed * 3.17) * 1.05;
      const theta = (i / count) * Math.PI * 2 + frac(seed * 7.13) * 0.45;
      const phi = (frac(seed * 11.41) - 0.5) * 1.6;
      const speed = (0.12 + frac(seed * 5.23) * 0.22) * (i % 2 === 0 ? 1 : -1);
      const scale = 0.65 + frac(seed * 9.71) * 0.95;
      const bobAmp = 0.06 + frac(seed * 4.37) * 0.1;
      const bobFreq = 0.9 + frac(seed * 2.83) * 1.2;
      const spin = {
        x: (frac(seed * 6.1) - 0.5) * 1.4,
        y: (frac(seed * 8.3) - 0.5) * 1.6,
        z: (frac(seed * 3.9) - 0.5) * 1.2,
      };
      const cursorWeight = 0.14 + frac(seed * 13.7) * 0.24;
      const color = i % 3 === 0 ? new THREE.Color("#00E5FF") : i % 3 === 1 ? new THREE.Color("#a78bfa") : new THREE.Color("#e0f2fe");

      items.push({
        radius,
        theta,
        phi,
        speed,
        scale,
        bobAmp,
        bobFreq,
        phase: frac(seed * 17.3) * Math.PI * 2,
        spin,
        cursorWeight,
        color,
      });
    }
    return items;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pointerSmooth = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    shards.forEach((s, i) => {
      mesh.setColorAt(i, s.color);
    });
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [shards]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const pulse = pulseSignalRef.current.strength;

    const targetPtr = pointerRef.current;
    pointerSmooth.current.x = THREE.MathUtils.lerp(pointerSmooth.current.x, targetPtr.x, 1 - Math.exp(-dt * 5));
    pointerSmooth.current.y = THREE.MathUtils.lerp(pointerSmooth.current.y, targetPtr.y, 1 - Math.exp(-dt * 5));

    material.emissiveIntensity = 0.42 + pulse * 0.85;

    for (let i = 0; i < count; i++) {
      const s = shards[i];
      const angle = reducedMotion ? s.theta : s.theta + t * s.speed;
      const r = s.radius + pulse * 0.38 * (0.6 + s.cursorWeight);
      const yBob = reducedMotion ? 0 : Math.sin(t * s.bobFreq + s.phase) * s.bobAmp;

      // Spherical-to-Cartesian orbital position + subtle cursor parallax drift
      const cosPhi = Math.cos(s.phi);
      const baseX = Math.cos(angle) * cosPhi * r;
      const baseY = Math.sin(s.phi) * r * 0.85 + yBob;
      const baseZ = Math.sin(angle) * cosPhi * r;

      const cursorOffsetX = pointerSmooth.current.x * s.cursorWeight * 0.9;
      const cursorOffsetY = pointerSmooth.current.y * s.cursorWeight * 0.9;

      dummy.position.set(baseX + cursorOffsetX, baseY + cursorOffsetY, baseZ);

      if (reducedMotion) {
        dummy.rotation.set(s.phase, s.theta, s.phi);
      } else {
        dummy.rotation.set(
          s.phase + t * s.spin.x + pointerSmooth.current.y * 0.45,
          s.theta + t * s.spin.y + pointerSmooth.current.x * 0.45,
          s.phi + t * s.spin.z
        );
      }

      const scalePulse = s.scale * (1 + pulse * 0.16);
      dummy.scale.setScalar(scalePulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} />;
}
