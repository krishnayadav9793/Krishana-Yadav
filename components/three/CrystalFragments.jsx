"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createCrystalRoughnessMap } from "./pbrTextures";

/**
 * Creates a faceted optical quartz/sapphire crystal prism with sharp flat faces
 * and realistic chamfered crown & pavilion proportions.
 */
function createFacetedCrystalPrismGeometry() {
  const pts = [
    new THREE.Vector2(0.0, -0.17),
    new THREE.Vector2(0.048, -0.09),
    new THREE.Vector2(0.068, 0.02),
    new THREE.Vector2(0.052, 0.12),
    new THREE.Vector2(0.0, 0.21),
  ];
  const indexed = new THREE.LatheGeometry(pts, 6);
  // Convert to non-indexed so each facet gets crisp flat-shaded normals for realistic highlights
  const geom = indexed.toNonIndexed();
  indexed.dispose();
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
  // Restrained count so shards frame the machine cleanly without visual clutter
  const count = tier === "low" ? 10 : 16;

  const roughnessMap = useMemo(() => createCrystalRoughnessMap(), []);

  const { geometry, material } = useMemo(() => {
    const geom = createFacetedCrystalPrismGeometry();
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e2e8f0"),
      emissive: new THREE.Color("#0f172a"),
      emissiveIntensity: 0.12,
      metalness: 0.08,
      roughness: 0.9,
      roughnessMap,
      ior: 1.72,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.28,
      iridescenceIOR: 1.4,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
      envMapIntensity: 2.35,
    });
    return { geometry: geom, material: mat };
  }, [roughnessMap]);

  const shards = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 1.61803398875;
      const frac = (v) => v - Math.floor(v);
      const radius = 1.98 + frac(seed * 3.17) * 0.62;
      const theta = (i / count) * Math.PI * 2 + frac(seed * 7.13) * 0.35;
      const phi = (frac(seed * 11.41) - 0.5) * 1.35;
      const speed = (0.045 + frac(seed * 5.23) * 0.065) * (i % 2 === 0 ? 1 : -1);
      const scale = 0.72 + frac(seed * 9.71) * 0.65;
      const bobAmp = 0.035 + frac(seed * 4.37) * 0.045;
      const bobFreq = 0.6 + frac(seed * 2.83) * 0.65;
      const spin = {
        x: (frac(seed * 6.1) - 0.5) * 0.35,
        y: (frac(seed * 8.3) - 0.5) * 0.42,
        z: (frac(seed * 3.9) - 0.5) * 0.3,
      };
      const cursorWeight = 0.08 + frac(seed * 13.7) * 0.14;
      const color =
        i % 3 === 0
          ? new THREE.Color("#bae6fd")
          : i % 3 === 1
          ? new THREE.Color("#ddd6fe")
          : new THREE.Color("#e2e8f0");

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
      roughnessMap.dispose();
    };
  }, [geometry, material, roughnessMap]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const pulse = pulseSignalRef.current.strength;

    const targetPtr = pointerRef.current;
    pointerSmooth.current.x = THREE.MathUtils.lerp(pointerSmooth.current.x, targetPtr.x, 1 - Math.exp(-dt * 4));
    pointerSmooth.current.y = THREE.MathUtils.lerp(pointerSmooth.current.y, targetPtr.y, 1 - Math.exp(-dt * 4));

    material.emissiveIntensity = 0.1 + pulse * 0.24;

    for (let i = 0; i < count; i++) {
      const s = shards[i];
      const angle = reducedMotion ? s.theta : s.theta + t * s.speed;
      const r = s.radius + pulse * 0.14 * (0.6 + s.cursorWeight);
      const yBob = reducedMotion ? 0 : Math.sin(t * s.bobFreq + s.phase) * s.bobAmp;

      const cosPhi = Math.cos(s.phi);
      const baseX = Math.cos(angle) * cosPhi * r;
      const baseY = Math.sin(s.phi) * r * 0.82 + yBob;
      const baseZ = Math.sin(angle) * cosPhi * r;

      const cursorOffsetX = pointerSmooth.current.x * s.cursorWeight * 0.65;
      const cursorOffsetY = pointerSmooth.current.y * s.cursorWeight * 0.65;

      dummy.position.set(baseX + cursorOffsetX, baseY + cursorOffsetY, baseZ);

      if (reducedMotion) {
        dummy.rotation.set(s.phase, s.theta, s.phi);
      } else {
        dummy.rotation.set(
          s.phase + t * s.spin.x + pointerSmooth.current.y * 0.22,
          s.theta + t * s.spin.y + pointerSmooth.current.x * 0.22,
          s.phi + t * s.spin.z
        );
      }

      dummy.scale.setScalar(s.scale * (1 + pulse * 0.06));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} />;
}
