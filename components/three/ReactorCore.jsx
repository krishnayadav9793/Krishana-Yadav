"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  AURA_FRAGMENT,
  AURA_VERTEX,
  ENERGY_CORE_FRAGMENT,
  ENERGY_CORE_VERTEX,
  PULSE_WAVE_FRAGMENT,
  PULSE_WAVE_VERTEX,
} from "./shaders";

const COLOR_CYAN = new THREE.Color("#00E5FF");
const COLOR_VIOLET = new THREE.Color("#8B5CF6");
const COLOR_DEEP = new THREE.Color("#5B21B6");

export default function ReactorCore({
  tier = "high",
  reducedMotion = false,
  isLight = false,
  pulseSignalRef,
  hoverRef,
  onHoverChange,
  onTriggerPulse,
}) {
  const coreGroupRef = useRef(null);
  const outerCrystalRef = useRef(null);
  const innerCrystalRef = useRef(null);
  const cageRef = useRef(null);
  const ribbonARef = useRef(null);
  const ribbonBRef = useRef(null);
  const pulseShellRef = useRef(null);
  const pulseRingRef = useRef(null);

  const hoverSmooth = useRef(0);
  const pulseWaveProgress = useRef(1);
  const lastPulseTime = useRef(-10);

  const isHighTier = tier === "high";
  const plasmaSegments = tier === "low" ? 24 : 44;

  // Geometries memoized for clean reuse & explicit disposal
  const geometries = useMemo(() => {
    const outerCrystal = new THREE.IcosahedronGeometry(1.02, 0);
    const innerCrystal = new THREE.OctahedronGeometry(0.86, 0);
    const crystalEdges = new THREE.EdgesGeometry(outerCrystal, 1);
    const plasmaSphere = new THREE.SphereGeometry(0.58, plasmaSegments, plasmaSegments);
    const ribbonA = new THREE.TorusKnotGeometry(0.37, 0.014, tier === "low" ? 48 : 88, 8, 2, 3);
    const ribbonB = new THREE.TorusKnotGeometry(0.32, 0.011, tier === "low" ? 48 : 88, 8, 3, 2);
    const auraSphere = new THREE.SphereGeometry(1.18, 28, 28);
    const pulseSphere = new THREE.SphereGeometry(1.0, 28, 28);
    const pulseRing = new THREE.TorusGeometry(1.0, 0.032, 16, 72);
    const hitSphere = new THREE.SphereGeometry(1.16, 16, 16);
    const collarRing = new THREE.TorusGeometry(0.98, 0.022, 12, 48);
    const prongGeom = new THREE.CylinderGeometry(0.022, 0.045, 0.28, 6);

    return {
      outerCrystal,
      innerCrystal,
      crystalEdges,
      plasmaSphere,
      ribbonA,
      ribbonB,
      auraSphere,
      pulseSphere,
      pulseRing,
      hitSphere,
      collarRing,
      prongGeom,
    };
  }, [plasmaSegments, tier]);

  // Materials memoized & disposed on cleanup
  const materials = useMemo(() => {
    const plasmaMat = new THREE.ShaderMaterial({
      vertexShader: ENERGY_CORE_VERTEX,
      fragmentShader: ENERGY_CORE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uPulse: { value: 0 },
        uColorCyan: { value: COLOR_CYAN },
        uColorViolet: { value: COLOR_VIOLET },
        uColorDeep: { value: COLOR_DEEP },
      },
      transparent: true,
    });

    const auraMat = new THREE.ShaderMaterial({
      vertexShader: AURA_VERTEX,
      fragmentShader: AURA_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uPulse: { value: 0 },
        uColorCyan: { value: COLOR_CYAN },
        uColorViolet: { value: COLOR_VIOLET },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });

    const pulseShellMat = new THREE.ShaderMaterial({
      vertexShader: PULSE_WAVE_VERTEX,
      fragmentShader: PULSE_WAVE_FRAGMENT,
      uniforms: {
        uProgress: { value: 1 },
        uColorCyan: { value: COLOR_CYAN },
        uColorViolet: { value: COLOR_VIOLET },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const pulseRingMat = new THREE.ShaderMaterial({
      vertexShader: PULSE_WAVE_VERTEX,
      fragmentShader: PULSE_WAVE_FRAGMENT,
      uniforms: {
        uProgress: { value: 1 },
        uColorCyan: { value: COLOR_CYAN },
        uColorViolet: { value: COLOR_VIOLET },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    // Single-pass physical iridescent crystal shell (zero expensive transmission FBO pass)
    const outerCrystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(isLight ? "#60a5fa" : "#bae6fd"),
      emissive: new THREE.Color("#3b0764"),
      emissiveIntensity: isLight ? 0.15 : 0.3,
      transparent: true,
      opacity: isHighTier ? 0.28 : 0.24,
      roughness: 0.04,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: isHighTier ? 0.95 : 0.5,
      iridescenceIOR: 1.45,
      envMapIntensity: 2.3,
      flatShading: true,
      depthWrite: false,
    });

    const innerCrystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c4b5fd"),
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
      flatShading: true,
      depthWrite: false,
    });

    const edgeMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#00E5FF"),
      transparent: true,
      opacity: 0.55,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    const ribbonAMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#00E5FF").multiplyScalar(1.8),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ribbonBMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#8B5CF6").multiplyScalar(1.9),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const metalCageMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cbd5e1"),
      metalness: 0.94,
      roughness: 0.16,
      envMapIntensity: 1.7,
    });

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    return {
      plasmaMat,
      auraMat,
      pulseShellMat,
      pulseRingMat,
      outerCrystalMat,
      innerCrystalMat,
      edgeMat,
      ribbonAMat,
      ribbonBMat,
      metalCageMat,
      hitMat,
    };
  }, [isHighTier, isLight]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  // Trigger local shockwave when global pulseSignalRef increments
  const observedPulseCount = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Detect newly triggered pulse
    if (pulseSignalRef.current.count !== observedPulseCount.current) {
      observedPulseCount.current = pulseSignalRef.current.count;
      pulseWaveProgress.current = 0;
      lastPulseTime.current = t;
    }

    // Smooth hover & pulse envelopes
    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 8));

    if (pulseWaveProgress.current < 1) {
      pulseWaveProgress.current = Math.min(1, pulseWaveProgress.current + dt * 1.15);
    }

    const pulseEnvelope = pulseSignalRef.current.strength;

    // Update shader uniforms
    materials.plasmaMat.uniforms.uTime.value = t;
    materials.plasmaMat.uniforms.uHover.value = hoverSmooth.current;
    materials.plasmaMat.uniforms.uPulse.value = pulseEnvelope;

    materials.auraMat.uniforms.uTime.value = t;
    materials.auraMat.uniforms.uHover.value = hoverSmooth.current;
    materials.auraMat.uniforms.uPulse.value = pulseEnvelope;

    materials.pulseShellMat.uniforms.uProgress.value = pulseWaveProgress.current;
    materials.pulseRingMat.uniforms.uProgress.value = pulseWaveProgress.current;

    // Edge highlight & ribbon intensity boost on hover/pulse
    materials.edgeMat.opacity = 0.45 + hoverSmooth.current * 0.35 + pulseEnvelope * 0.4;
    const ribbonBoost = 1.7 + hoverSmooth.current * 0.9 + pulseEnvelope * 1.8;
    materials.ribbonAMat.color.set("#00E5FF").multiplyScalar(ribbonBoost);
    materials.ribbonBMat.color.set("#8B5CF6").multiplyScalar(ribbonBoost);

    // Expanding shockwave meshes
    if (pulseShellRef.current && pulseRingRef.current) {
      const p = pulseWaveProgress.current;
      const active = p < 0.99;
      pulseShellRef.current.visible = active;
      pulseRingRef.current.visible = active;
      if (active) {
        const easeOut = 1 - Math.pow(1 - p, 3);
        const shellScale = 1.0 + easeOut * 1.45;
        const ringScale = 1.05 + easeOut * 1.85;
        pulseShellRef.current.scale.setScalar(shellScale);
        pulseRingRef.current.scale.setScalar(ringScale);
        pulseRingRef.current.rotation.x = Math.PI * 0.42 + p * 0.6;
        pulseRingRef.current.rotation.y = p * 1.2;
      }
    }

    if (reducedMotion) return;

    const spinBoost = 1 + hoverSmooth.current * 0.55 + pulseEnvelope * 2.2;

    if (outerCrystalRef.current) {
      outerCrystalRef.current.rotation.y += dt * 0.28 * spinBoost;
      outerCrystalRef.current.rotation.x += dt * 0.14 * spinBoost;
      const breath = 1 + Math.sin(t * 2.1) * 0.015 + hoverSmooth.current * 0.04 + pulseEnvelope * 0.08;
      outerCrystalRef.current.scale.setScalar(breath);
    }

    if (innerCrystalRef.current) {
      innerCrystalRef.current.rotation.y -= dt * 0.45 * spinBoost;
      innerCrystalRef.current.rotation.z += dt * 0.25 * spinBoost;
    }

    if (cageRef.current) {
      cageRef.current.rotation.y += dt * 0.28 * spinBoost;
      cageRef.current.rotation.x += dt * 0.14 * spinBoost;
    }

    if (ribbonARef.current) {
      ribbonARef.current.rotation.y += dt * 1.15 * spinBoost;
      ribbonARef.current.rotation.x += dt * 0.65 * spinBoost;
    }

    if (ribbonBRef.current) {
      ribbonBRef.current.rotation.y -= dt * 0.95 * spinBoost;
      ribbonBRef.current.rotation.z += dt * 0.85 * spinBoost;
    }
  });

  const handlePointerOver = (e) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    onHoverChange?.(true);
  };

  const handlePointerOut = (e) => {
    e.stopPropagation();
    document.body.style.cursor = "auto";
    onHoverChange?.(false);
  };

  const handleClick = (e) => {
    e.stopPropagation();
    onTriggerPulse?.();
  };

  // Six polar/equatorial mechanical emitter prongs clamping the crystalline core
  const prongTransforms = useMemo(
    () => [
      { pos: [0, 1.06, 0], rot: [0, 0, 0] },
      { pos: [0, -1.06, 0], rot: [Math.PI, 0, 0] },
      { pos: [1.06, 0, 0], rot: [0, 0, -Math.PI / 2] },
      { pos: [-1.06, 0, 0], rot: [0, 0, Math.PI / 2] },
      { pos: [0, 0, 1.06], rot: [Math.PI / 2, 0, 0] },
      { pos: [0, 0, -1.06], rot: [-Math.PI / 2, 0, 0] },
    ],
    []
  );

  return (
    <group ref={coreGroupRef}>
      {/* Interactive Raycast Hitbox for reliable hover & click/tap */}
      <mesh
        geometry={geometries.hitSphere}
        material={materials.hitMat}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      {/* Inner Swirling Blue-Purple Energy Source */}
      <mesh geometry={geometries.plasmaSphere} material={materials.plasmaMat} />

      {/* Counter-twisted Plasma Filaments inside Core */}
      <mesh ref={ribbonARef} geometry={geometries.ribbonA} material={materials.ribbonAMat} />
      <mesh ref={ribbonBRef} geometry={geometries.ribbonB} material={materials.ribbonBMat} />

      {/* Inner Refractive Crystal Prism */}
      <mesh ref={innerCrystalRef} geometry={geometries.innerCrystal} material={materials.innerCrystalMat} />

      {/* Outer Transparent Faceted Crystalline Core */}
      <mesh ref={outerCrystalRef} geometry={geometries.outerCrystal} material={materials.outerCrystalMat}>
        <lineSegments geometry={geometries.crystalEdges} material={materials.edgeMat} />
      </mesh>

      {/* Precision Metallic Core Clamping Collars & Prongs */}
      <group ref={cageRef}>
        <mesh geometry={geometries.collarRing} material={materials.metalCageMat} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geometries.collarRing} material={materials.metalCageMat} rotation={[0, Math.PI / 4, 0]} />
        {prongTransforms.map((p, idx) => (
          <mesh
            key={idx}
            geometry={geometries.prongGeom}
            material={materials.metalCageMat}
            position={p.pos}
            rotation={p.rot}
          />
        ))}
      </group>

      {/* Volumetric Fresnel Energy Aura */}
      <mesh geometry={geometries.auraSphere} material={materials.auraMat} />

      {/* Click-Triggered Expanding Shockwave Shell & Toroidal Wave */}
      <mesh ref={pulseShellRef} geometry={geometries.pulseSphere} material={materials.pulseShellMat} visible={false} />
      <mesh ref={pulseRingRef} geometry={geometries.pulseRing} material={materials.pulseRingMat} visible={false} />
    </group>
  );
}
