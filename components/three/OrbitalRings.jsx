"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/**
 * Generates a chamfered machined-metal ring cross-section using LatheGeometry.
 * Avoids generic torus primitives and yields crisp bevel highlights under Environment lighting.
 */
function createMachinedRingGeometry(innerR, outerR, halfHeight, bevel, radialSegments = 84) {
  const pts = [
    new THREE.Vector2(innerR + bevel, -halfHeight),
    new THREE.Vector2(outerR - bevel, -halfHeight),
    new THREE.Vector2(outerR, -halfHeight + bevel),
    new THREE.Vector2(outerR, halfHeight - bevel),
    new THREE.Vector2(outerR - bevel, halfHeight),
    new THREE.Vector2(innerR + bevel, halfHeight),
    new THREE.Vector2(innerR, halfHeight - bevel),
    new THREE.Vector2(innerR, -halfHeight + bevel),
    new THREE.Vector2(innerR + bevel, -halfHeight),
  ];
  const geom = new THREE.LatheGeometry(pts, radialSegments);
  geom.rotateX(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

export default function OrbitalRings({ tier = "high", reducedMotion = false, pulseSignalRef, hoverRef }) {
  const ring1Ref = useRef(null);
  const ring2Ref = useRef(null);
  const ring3Ref = useRef(null);
  const ring4Ref = useRef(null);
  const cradleRef = useRef(null);

  const hoverSmooth = useRef(0);
  const segs = tier === "low" ? 56 : 96;

  const geometries = useMemo(() => {
    // 4 Machined Metallic Orbital Rings at distinct radii
    const ring1Chassis = createMachinedRingGeometry(2.14, 2.34, 0.055, 0.018, segs);
    const ring1InnerStrip = new THREE.TorusGeometry(2.135, 0.015, 10, segs);
    const ring1InnerGlow = new THREE.TorusGeometry(2.135, 0.042, 10, segs);
    const ring1OuterArc = new THREE.TorusGeometry(2.355, 0.014, 10, 28, Math.PI * 0.36);

    const ring2Chassis = createMachinedRingGeometry(1.78, 1.94, 0.048, 0.015, segs);
    const ring2Strip = new THREE.TorusGeometry(1.86, 0.016, 10, 24, Math.PI * 0.42);

    const ring3Chassis = createMachinedRingGeometry(1.46, 1.61, 0.042, 0.013, segs);
    const ring3Strip = new THREE.TorusGeometry(1.455, 0.014, 10, segs);
    const ring3Glow = new THREE.TorusGeometry(1.455, 0.038, 10, segs);

    const ring4Chassis = createMachinedRingGeometry(1.2, 1.3, 0.028, 0.01, segs);
    const ring4Strip = new THREE.TorusGeometry(1.195, 0.012, 10, segs);
    const ring4Glow = new THREE.TorusGeometry(1.195, 0.032, 10, segs);

    // Mechanical details: structural clamps, emitter housings, stabilizer fins, outer gimbal arches
    const clampBlock = new THREE.BoxGeometry(0.14, 0.16, 0.28);
    const emitterNozzle = new THREE.CylinderGeometry(0.032, 0.058, 0.16, 8);
    const emitterTip = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8);
    const finPlate = new THREE.BoxGeometry(0.035, 0.22, 0.11);
    const microPylon = new THREE.CylinderGeometry(0.018, 0.026, 0.14, 6);

    // Outer magnetic suspension cradle arcs (top & bottom polar stabilizers)
    const cradleArc = createMachinedRingGeometry(2.58, 2.68, 0.035, 0.012, 48);
    const cradleStrut = new THREE.BoxGeometry(0.06, 0.32, 0.09);

    return {
      ring1Chassis,
      ring1InnerStrip,
      ring1InnerGlow,
      ring1OuterArc,
      ring2Chassis,
      ring2Strip,
      ring3Chassis,
      ring3Strip,
      ring3Glow,
      ring4Chassis,
      ring4Strip,
      ring4Glow,
      clampBlock,
      emitterNozzle,
      emitterTip,
      finPlate,
      microPylon,
      cradleArc,
      cradleStrut,
    };
  }, [segs]);

  const materials = useMemo(() => {
    const silverAlloy = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dbe4f0"),
      metalness: 0.94,
      roughness: 0.15,
      envMapIntensity: 1.85,
    });

    const darkTitanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2b3347"),
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.5,
    });

    const brushedSteel = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#94a3b8"),
      metalness: 0.95,
      roughness: 0.19,
      envMapIntensity: 1.7,
    });

    // High-dynamic-range emissive light strips for Bloom
    const cyanLightStrip = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#00E5FF"),
      emissive: new THREE.Color("#00E5FF"),
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1,
      toneMapped: false,
    });

    const violetLightStrip = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#8B5CF6"),
      emissive: new THREE.Color("#8B5CF6"),
      emissiveIntensity: 2.4,
      roughness: 0.2,
      metalness: 0.1,
      toneMapped: false,
    });

    const cyanGlowHalo = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#00E5FF"),
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const violetGlowHalo = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#8B5CF6"),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      silverAlloy,
      darkTitanium,
      brushedSteel,
      cyanLightStrip,
      violetLightStrip,
      cyanGlowHalo,
      violetGlowHalo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  // Precomputed radial placements for mechanical brackets & nozzles
  const ring1Clamps = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3), []);
  const ring2Arcs = useMemo(() => [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3], []);
  const ring3Projectors = useMemo(() => [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2], []);
  const ring4Pylons = useMemo(() => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 6));
    const pulse = pulseSignalRef.current.strength;

    // Modulate light strip emissive glow dynamically with hover & core pulse
    const cyanBoost = 2.1 + hoverSmooth.current * 1.0 + pulse * 2.2 + Math.sin(t * 2.5) * 0.2;
    const violetBoost = 2.3 + hoverSmooth.current * 1.1 + pulse * 2.4 + Math.cos(t * 2.1) * 0.2;
    materials.cyanLightStrip.emissiveIntensity = cyanBoost;
    materials.violetLightStrip.emissiveIntensity = violetBoost;
    materials.cyanGlowHalo.opacity = 0.18 + hoverSmooth.current * 0.14 + pulse * 0.26;
    materials.violetGlowHalo.opacity = 0.2 + hoverSmooth.current * 0.14 + pulse * 0.28;

    if (reducedMotion) return;

    const speedScale = 1 + hoverSmooth.current * 0.45 + pulse * 1.65;

    // 4 Rings rotating on distinct tilted 3D axes at different speeds & directions
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.22 * speedScale;
      ring1Ref.current.rotation.y += dt * 0.07 * speedScale;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.36 * speedScale;
      ring2Ref.current.rotation.x += dt * 0.14 * speedScale;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z += dt * 0.48 * speedScale;
      ring3Ref.current.rotation.y -= dt * 0.18 * speedScale;
    }
    if (ring4Ref.current) {
      ring4Ref.current.rotation.z -= dt * 0.72 * speedScale;
      ring4Ref.current.rotation.x -= dt * 0.24 * speedScale;
    }
    if (cradleRef.current) {
      cradleRef.current.rotation.y = Math.sin(t * 0.25) * 0.18;
      cradleRef.current.rotation.z = Math.cos(t * 0.2) * 0.08;
    }
  });

  return (
    <group>
      {/* Outer Magnetic Suspension Cradle (XY ring + connected polar emitter struts) */}
      <group ref={cradleRef} rotation={[0.18, 0.2, -0.14]}>
        <mesh geometry={geometries.cradleArc} material={materials.darkTitanium} />
        {[0, Math.PI].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.cradleStrut} material={materials.silverAlloy} position={[0, 2.52, 0]} />
            <mesh geometry={geometries.emitterTip} material={materials.cyanLightStrip} position={[0, 2.34, 0]} />
          </group>
        ))}
      </group>

      {/* RING 1: Outer Primary Containment Gimbal */}
      <group ref={ring1Ref} rotation={[0.45, 0.28, 0.1]}>
        <mesh geometry={geometries.ring1Chassis} material={materials.silverAlloy} />
        <mesh geometry={geometries.ring1InnerStrip} material={materials.cyanLightStrip} />
        <mesh geometry={geometries.ring1InnerGlow} material={materials.cyanGlowHalo} />
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, idx) => (
          <mesh key={idx} geometry={geometries.ring1OuterArc} material={materials.violetLightStrip} rotation={[0, 0, ang]} />
        ))}
        {ring1Clamps.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.clampBlock} material={materials.darkTitanium} position={[2.24, 0, 0]} />
            <mesh geometry={geometries.finPlate} material={materials.brushedSteel} position={[2.39, 0, 0]} />
            <mesh
              geometry={geometries.emitterTip}
              material={idx % 2 === 0 ? materials.cyanLightStrip : materials.violetLightStrip}
              position={[2.06, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            />
          </group>
        ))}
      </group>

      {/* RING 2: High-Inclination Gyro Ring */}
      <group ref={ring2Ref} rotation={[1.05, -0.45, 0.6]}>
        <mesh geometry={geometries.ring2Chassis} material={materials.darkTitanium} />
        {ring2Arcs.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.ring2Strip} material={materials.violetLightStrip} position={[0, 0, 0.045]} />
            <mesh geometry={geometries.ring2Strip} material={materials.cyanLightStrip} position={[0, 0, -0.045]} />
            <mesh geometry={geometries.clampBlock} material={materials.silverAlloy} position={[1.86, 0, 0]} scale={[0.85, 0.85, 0.75]} />
          </group>
        ))}
      </group>

      {/* RING 3: Orthogonal Accelerator Ring with Inward Emitter Nozzles */}
      <group ref={ring3Ref} rotation={[-0.78, 0.72, -0.5]}>
        <mesh geometry={geometries.ring3Chassis} material={materials.silverAlloy} />
        <mesh geometry={geometries.ring3Strip} material={materials.cyanLightStrip} />
        <mesh geometry={geometries.ring3Glow} material={materials.cyanGlowHalo} />
        {ring3Projectors.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.clampBlock} material={materials.darkTitanium} position={[1.54, 0, 0]} scale={[0.75, 0.75, 0.65]} />
            <mesh
              geometry={geometries.emitterNozzle}
              material={materials.brushedSteel}
              position={[1.38, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            />
            <mesh
              geometry={geometries.emitterTip}
              material={materials.cyanLightStrip}
              position={[1.29, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            />
          </group>
        ))}
      </group>

      {/* RING 4: Inner High-Velocity Singularity Halo */}
      <group ref={ring4Ref} rotation={[1.25, 0.52, -0.95]}>
        <mesh geometry={geometries.ring4Chassis} material={materials.brushedSteel} />
        <mesh geometry={geometries.ring4Strip} material={materials.violetLightStrip} />
        <mesh geometry={geometries.ring4Glow} material={materials.violetGlowHalo} />
        {ring4Pylons.map((ang, idx) => (
          <mesh
            key={idx}
            geometry={geometries.microPylon}
            material={materials.silverAlloy}
            position={[Math.cos(ang) * 1.25, Math.sin(ang) * 1.25, 0]}
            rotation={[0, 0, ang - Math.PI / 2]}
          />
        ))}
      </group>
    </group>
  );
}
