"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createBrushedTitaniumMaps, createPolishedChromeMaps } from "./pbrTextures";

/**
 * Generates a stepped, grooved, chamfered aerospace/watchmaker ring profile via LatheGeometry.
 */
function createSteppedRingGeometry(innerR, outerR, halfHeight, radialSegments = 112) {
  const w = outerR - innerR;
  const b = Math.min(w * 0.12, halfHeight * 0.34);
  const grooveDepth = w * 0.08;
  const grooveH = halfHeight * 0.36;

  const pts = [
    new THREE.Vector2(innerR + b, -halfHeight),
    new THREE.Vector2(outerR - b, -halfHeight),
    new THREE.Vector2(outerR, -halfHeight + b),
    new THREE.Vector2(outerR, -grooveH),
    new THREE.Vector2(outerR - grooveDepth, -grooveH * 0.72),
    new THREE.Vector2(outerR - grooveDepth, grooveH * 0.72),
    new THREE.Vector2(outerR, grooveH),
    new THREE.Vector2(outerR, halfHeight - b),
    new THREE.Vector2(outerR - b, halfHeight),
    new THREE.Vector2(innerR + b, halfHeight),
    new THREE.Vector2(innerR, halfHeight - b),
    new THREE.Vector2(innerR, grooveH * 0.8),
    new THREE.Vector2(innerR + grooveDepth * 0.85, grooveH * 0.55),
    new THREE.Vector2(innerR + grooveDepth * 0.85, -grooveH * 0.55),
    new THREE.Vector2(innerR, -grooveH * 0.8),
    new THREE.Vector2(innerR, -halfHeight + b),
    new THREE.Vector2(innerR + b, -halfHeight),
  ];

  const geom = new THREE.LatheGeometry(pts, radialSegments);
  geom.rotateX(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a chamfered machined clamp housing using ExtrudeGeometry.
 */
function createChamferedBracketGeometry(width, height, depth, bevel = 0.014) {
  const hw = width * 0.5 - bevel;
  const hh = height * 0.5 - bevel;
  const notch = hw * 0.32;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh + notch * 0.5);
  shape.lineTo(-hw + notch * 0.5, -hh);
  shape.lineTo(hw - notch * 0.5, -hh);
  shape.lineTo(hw, -hh + notch * 0.5);
  shape.lineTo(hw, hh - notch * 0.5);
  shape.lineTo(hw - notch * 0.5, hh);
  shape.lineTo(-hw + notch * 0.5, hh);
  shape.lineTo(-hw, hh - notch * 0.5);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a precision-turned magnetic emitter lens barrel via LatheGeometry.
 */
function createEmitterBarrelGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.062, 0.015),
    new THREE.Vector2(0.062, 0.045),
    new THREE.Vector2(0.048, 0.058),
    new THREE.Vector2(0.048, 0.105),
    new THREE.Vector2(0.036, 0.128),
    new THREE.Vector2(0.024, 0.128),
    new THREE.Vector2(0.02, 0.105),
    new THREE.Vector2(0.0, 0.105),
  ];
  const geom = new THREE.LatheGeometry(pts, 24);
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
  const segs = tier === "low" ? 64 : 112;

  const textures = useMemo(() => {
    const titanium = createBrushedTitaniumMaps(8, 1);
    const chrome = createPolishedChromeMaps(14, 1);
    return { titanium, chrome };
  }, []);

  const geometries = useMemo(() => {
    // 1. Outer Primary Containment Gimbal (Layered titanium outer + chrome inner bevel + recessed optical slits)
    const ring1Chassis = createSteppedRingGeometry(2.16, 2.38, 0.064, segs);
    const ring1InnerBezel = createSteppedRingGeometry(2.09, 2.155, 0.038, segs);
    const ring1ConduitArc = new THREE.TorusGeometry(2.152, 0.0085, 10, 32, Math.PI * 0.24);
    const ring1OuterConduit = new THREE.TorusGeometry(2.362, 0.0075, 10, 28, Math.PI * 0.2);

    // 2. High-Inclination Polished Dark Chrome Gyro Ring
    const ring2Chassis = createSteppedRingGeometry(1.78, 1.95, 0.052, segs);
    const ring2InnerTrack = createSteppedRingGeometry(1.73, 1.775, 0.026, segs);
    const ring2Conduit = new THREE.TorusGeometry(1.86, 0.008, 10, 26, Math.PI * 0.22);

    // 3. Orthogonal Brushed Titanium Accelerator Ring
    const ring3Chassis = createSteppedRingGeometry(1.46, 1.61, 0.044, segs);
    const ring3Conduit = new THREE.TorusGeometry(1.456, 0.0075, 10, 28, Math.PI * 0.26);

    // 4. Inner Escapement / Vernier Halo
    const ring4Chassis = createSteppedRingGeometry(1.2, 1.29, 0.028, segs);
    const ring4Conduit = new THREE.TorusGeometry(1.196, 0.0065, 10, 24, Math.PI * 0.22);

    // Precision Mechanical Hardware
    const clampBracket = createChamferedBracketGeometry(0.16, 0.14, 0.26, 0.015);
    const smallBracket = createChamferedBracketGeometry(0.11, 0.1, 0.18, 0.012);
    const emitterBarrel = createEmitterBarrelGeometry();
    const emitterOptic = new THREE.SphereGeometry(0.021, 16, 16);
    const hexBolt = new THREE.CylinderGeometry(0.013, 0.013, 0.018, 6);
    const trunnionPin = new THREE.CylinderGeometry(0.032, 0.032, 0.16, 20);
    const trunnionCollar = new THREE.CylinderGeometry(0.052, 0.052, 0.05, 24);
    const finBlade = createChamferedBracketGeometry(0.036, 0.18, 0.085, 0.008);

    // Outer Polar Suspension Cradle
    const cradleArc = createSteppedRingGeometry(2.58, 2.68, 0.038, 64);
    const cradleJoint = createChamferedBracketGeometry(0.15, 0.28, 0.14, 0.015);

    return {
      ring1Chassis,
      ring1InnerBezel,
      ring1ConduitArc,
      ring1OuterConduit,
      ring2Chassis,
      ring2InnerTrack,
      ring2Conduit,
      ring3Chassis,
      ring3Conduit,
      ring4Chassis,
      ring4Conduit,
      clampBracket,
      smallBracket,
      emitterBarrel,
      emitterOptic,
      hexBolt,
      trunnionPin,
      trunnionCollar,
      finBlade,
      cradleArc,
      cradleJoint,
    };
  }, [segs]);

  const materials = useMemo(() => {
    // Dark Brushed Titanium with machining marks & micro-scratches
    const brushedTitanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#5b6780"),
      metalness: 0.9,
      roughness: 0.82, // modulated by roughnessMap (~0.24-0.40 effective)
      normalMap: textures.titanium.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: textures.titanium.roughnessMap,
      envMapIntensity: 1.7,
    });

    // Polished Dark Chrome with engraved precision markings
    const darkChrome = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#363f52"),
      metalness: 0.97,
      roughness: 0.92, // modulated by chrome roughnessMap (~0.09-0.18 effective)
      normalMap: textures.chrome.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.chrome.roughnessMap,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      envMapIntensity: 2.1,
    });

    // Satin Machined Silver Steel for bolts, collars, and trunnion bearings
    const satinSteel = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b4c0d0"),
      metalness: 0.96,
      roughness: 0.24,
      normalMap: textures.titanium.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      envMapIntensity: 1.8,
    });

    // Controlled, physically seated optical emissives (no washed-out additive neon)
    const cyanOptic = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#042f40"),
      emissive: new THREE.Color("#00E5FF"),
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.2,
      toneMapped: true,
    });

    const violetOptic = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f1147"),
      emissive: new THREE.Color("#8B5CF6"),
      emissiveIntensity: 1.45,
      roughness: 0.15,
      metalness: 0.2,
      toneMapped: true,
    });

    return {
      brushedTitanium,
      darkChrome,
      satinSteel,
      cyanOptic,
      violetOptic,
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      textures.titanium.normalMap.dispose();
      textures.titanium.roughnessMap.dispose();
      textures.chrome.normalMap.dispose();
      textures.chrome.roughnessMap.dispose();
    };
  }, [geometries, materials, textures]);

  const ring1Angles = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3), []);
  const ring1Arcs = useMemo(() => [0.22, (2 * Math.PI) / 3 + 0.22, (4 * Math.PI) / 3 + 0.22], []);
  const ring2Arcs = useMemo(() => [0.15, (2 * Math.PI) / 3 + 0.15, (4 * Math.PI) / 3 + 0.15], []);
  const ring3Projectors = useMemo(() => [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2], []);
  const ring4Ticks = useMemo(() => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 4.5));
    const pulse = pulseSignalRef.current.strength;

    // Restrained, sophisticated modulation of embedded optical conduits
    materials.cyanOptic.emissiveIntensity =
      1.15 + hoverSmooth.current * 0.65 + pulse * 1.45 + Math.sin(t * 1.6) * 0.12;
    materials.violetOptic.emissiveIntensity =
      1.2 + hoverSmooth.current * 0.7 + pulse * 1.55 + Math.cos(t * 1.4) * 0.12;

    if (reducedMotion) return;

    // Weighted horological rotation rates (smooth, deliberate mechanical inertia)
    const speedScale = 1 + hoverSmooth.current * 0.22 + pulse * 0.68;

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.11 * speedScale;
      ring1Ref.current.rotation.y += dt * 0.035 * speedScale;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.17 * speedScale;
      ring2Ref.current.rotation.x += dt * 0.06 * speedScale;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z += dt * 0.24 * speedScale;
      ring3Ref.current.rotation.y -= dt * 0.08 * speedScale;
    }
    if (ring4Ref.current) {
      ring4Ref.current.rotation.z -= dt * 0.34 * speedScale;
      ring4Ref.current.rotation.x -= dt * 0.1 * speedScale;
    }
    if (cradleRef.current) {
      cradleRef.current.rotation.y = 0.2 + Math.sin(t * 0.22) * 0.12;
      cradleRef.current.rotation.z = -0.14 + Math.cos(t * 0.18) * 0.05;
    }
  });

  return (
    <group>
      {/* OUTER SUSPENSION CRADLE WITH POLAR TRUNNION BEARINGS */}
      <group ref={cradleRef} rotation={[0.16, 0.2, -0.14]}>
        <mesh geometry={geometries.cradleArc} material={materials.darkChrome} castShadow receiveShadow />
        {[0, Math.PI].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.cradleJoint} material={materials.brushedTitanium} position={[0, 2.53, 0]} castShadow />
            <mesh geometry={geometries.trunnionCollar} material={materials.satinSteel} position={[0, 2.41, 0]} />
            <mesh geometry={geometries.trunnionPin} material={materials.satinSteel} position={[0, 2.34, 0]} />
            <mesh geometry={geometries.emitterOptic} material={materials.cyanOptic} position={[0, 2.26, 0]} />
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[-0.045, 2.58, 0.072]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[0.045, 2.58, 0.072]} rotation={[Math.PI / 2, 0, 0]} />
          </group>
        ))}
        {[Math.PI / 2, -Math.PI / 2].map((ang, i) => (
          <group key={`eq-${i}`} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.smallBracket} material={materials.satinSteel} position={[0, 2.63, 0]} rotation={[0, 0, Math.PI / 2]} />
            <mesh geometry={geometries.hexBolt} material={materials.darkChrome} position={[0, 2.63, 0.095]} rotation={[Math.PI / 2, 0, 0]} />
          </group>
        ))}
      </group>

      {/* RING 1: Outer Primary Containment Gimbal (Brushed Titanium + Dark Chrome Inner Bezel) */}
      <group ref={ring1Ref} rotation={[0.42, 0.26, 0.1]}>
        <mesh geometry={geometries.ring1Chassis} material={materials.brushedTitanium} castShadow receiveShadow />
        <mesh geometry={geometries.ring1InnerBezel} material={materials.darkChrome} castShadow receiveShadow />

        {ring1Arcs.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.ring1ConduitArc} material={materials.cyanOptic} />
            <mesh geometry={geometries.ring1OuterConduit} material={materials.violetOptic} />
          </group>
        ))}

        {ring1Angles.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.clampBracket} material={materials.darkChrome} position={[2.27, 0, 0]} castShadow receiveShadow />
            {/* Recessed dual hex socket fasteners on each bracket */}
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[2.27, 0.04, 0.132]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[2.27, -0.04, 0.132]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[2.27, 0.04, -0.132]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={geometries.hexBolt} material={materials.satinSteel} position={[2.27, -0.04, -0.132]} rotation={[Math.PI / 2, 0, 0]} />

            {idx % 2 === 0 ? (
              <group position={[2.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <mesh geometry={geometries.emitterBarrel} material={materials.satinSteel} castShadow />
                <mesh geometry={geometries.emitterOptic} material={materials.cyanOptic} position={[0, 0.115, 0]} />
              </group>
            ) : (
              <mesh geometry={geometries.finBlade} material={materials.brushedTitanium} position={[2.41, 0, 0]} />
            )}
          </group>
        ))}
      </group>

      {/* RING 2: High-Inclination Polished Dark Chrome Gyro Ring */}
      <group ref={ring2Ref} rotation={[1.02, -0.44, 0.58]}>
        <mesh geometry={geometries.ring2Chassis} material={materials.darkChrome} castShadow receiveShadow />
        <mesh geometry={geometries.ring2InnerTrack} material={materials.brushedTitanium} receiveShadow />

        {ring2Arcs.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.ring2Conduit} material={materials.violetOptic} position={[0, 0, 0.036]} />
            <mesh geometry={geometries.ring2Conduit} material={materials.cyanOptic} position={[0, 0, -0.036]} />
            <mesh geometry={geometries.smallBracket} material={materials.satinSteel} position={[1.86, 0, 0]} castShadow />
            <mesh geometry={geometries.hexBolt} material={materials.darkChrome} position={[1.86, 0, 0.095]} rotation={[Math.PI / 2, 0, 0]} />
          </group>
        ))}

        {/* Twin Trunnion Pivot Joints */}
        {[0, Math.PI].map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.trunnionCollar} material={materials.satinSteel} position={[1.97, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
          </group>
        ))}
      </group>

      {/* RING 3: Orthogonal Brushed Titanium Accelerator Ring with Magnetic Projectors */}
      <group ref={ring3Ref} rotation={[-0.78, 0.72, -0.5]}>
        <mesh geometry={geometries.ring3Chassis} material={materials.brushedTitanium} castShadow receiveShadow />
        {[0, Math.PI].map((ang, idx) => (
          <mesh key={idx} geometry={geometries.ring3Conduit} material={materials.cyanOptic} rotation={[0, 0, ang + 0.35]} />
        ))}

        {ring3Projectors.map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh geometry={geometries.smallBracket} material={materials.darkChrome} position={[1.54, 0, 0]} castShadow />
            <group position={[1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh geometry={geometries.emitterBarrel} material={materials.satinSteel} castShadow />
              <mesh
                geometry={geometries.emitterOptic}
                material={idx % 2 === 0 ? materials.cyanOptic : materials.violetOptic}
                position={[0, 0.115, 0]}
              />
            </group>
          </group>
        ))}
      </group>

      {/* RING 4: Inner Escapement / Vernier Halo */}
      <group ref={ring4Ref} rotation={[1.25, 0.52, -0.95]}>
        <mesh geometry={geometries.ring4Chassis} material={materials.darkChrome} castShadow receiveShadow />
        {[0, Math.PI].map((ang, idx) => (
          <mesh key={idx} geometry={geometries.ring4Conduit} material={materials.violetOptic} rotation={[0, 0, ang + 0.25]} />
        ))}
        {ring4Ticks.map((ang, idx) => (
          <mesh
            key={idx}
            geometry={geometries.finBlade}
            material={materials.satinSteel}
            position={[Math.cos(ang) * 1.245, Math.sin(ang) * 1.245, 0]}
            rotation={[0, 0, ang]}
            scale={[0.55, 0.45, 0.6]}
          />
        ))}
      </group>
    </group>
  );
}
