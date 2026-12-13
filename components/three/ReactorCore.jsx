"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AURA_FRAGMENT,
  AURA_VERTEX,
  ENERGY_CORE_FRAGMENT,
  ENERGY_CORE_VERTEX,
  PARTICLE_FRAGMENT,
  PARTICLE_VERTEX,
  PULSE_WAVE_FRAGMENT,
  PULSE_WAVE_VERTEX,
} from "./shaders";
import { createBrushedTitaniumMaps, createCrystalRoughnessMap } from "./pbrTextures";

const COLOR_CYAN = new THREE.Color("#00E5FF");
const COLOR_VIOLET = new THREE.Color("#8B5CF6");
const COLOR_DEEP = new THREE.Color("#5B21B6");

/**
 * Generates a precision-cut multi-faceted optical crystal shell by lightly
 * chamfering/subdividing an icosahedron-dodecahedron dual form.
 */
function createPrecisionCrystalGeometry(radius = 1.02) {
  const geom = new THREE.IcosahedronGeometry(radius, 1);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a stepped dark-titanium internal containment collar via LatheGeometry.
 */
function createInternalCollarGeometry(innerR, outerR, halfHeight) {
  const b = 0.008;
  const pts = [
    new THREE.Vector2(innerR + b, -halfHeight),
    new THREE.Vector2(outerR - b, -halfHeight),
    new THREE.Vector2(outerR, -halfHeight + b),
    new THREE.Vector2(outerR, halfHeight - b),
    new THREE.Vector2(outerR - b, halfHeight),
    new THREE.Vector2(innerR + b, halfHeight),
    new THREE.Vector2(innerR, halfHeight - b),
    new THREE.Vector2(innerR, -halfHeight + b),
    new THREE.Vector2(innerR + b, -halfHeight),
  ];
  const geom = new THREE.LatheGeometry(pts, 64);
  geom.rotateX(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

export default function ReactorCore({
  tier = "high",
  reducedMotion = false,
  isLight = false,
  pulseSignalRef,
  hoverRef,
  onHoverChange,
  onTriggerPulse,
}) {
  const { gl } = useThree();
  const outerCrystalRef = useRef(null);
  const innerLatticeRef = useRef(null);
  const cageRef = useRef(null);
  const innerMotesRef = useRef(null);
  const pulseRingARef = useRef(null);
  const pulseRingBRef = useRef(null);

  const hoverSmooth = useRef(0);
  const pulseWaveProgress = useRef(1);

  const isHighTier = tier === "high";
  const plasmaSegments = tier === "low" ? 28 : 48;
  const internalMoteCount = tier === "low" ? 32 : 68;

  const textures = useMemo(() => {
    const titanium = createBrushedTitaniumMaps(4, 1);
    const crystalRoughness = createCrystalRoughnessMap();
    return { titanium, crystalRoughness };
  }, []);

  // Geometries memoized for reuse & clean GPU disposal
  const geometries = useMemo(() => {
    const outerCrystal = createPrecisionCrystalGeometry(1.02);
    const innerRefractionWall = createPrecisionCrystalGeometry(0.95);
    const innerGeometricPrism = new THREE.OctahedronGeometry(0.68, 0);
    const plasmaSphere = new THREE.SphereGeometry(0.46, plasmaSegments, plasmaSegments);
    const innerSingularity = new THREE.SphereGeometry(0.2, 24, 24);
    const auraSphere = new THREE.SphereGeometry(0.84, 28, 28);

    // Precision internal titanium containment collars & optical focus cones
    const internalCollar = createInternalCollarGeometry(0.75, 0.81, 0.022);
    const emitterHousing = new THREE.CylinderGeometry(0.026, 0.044, 0.16, 20);
    const emitterLens = new THREE.SphereGeometry(0.022, 16, 16);

    // Refined thin harmonic shockwave rings (replacing bulky sphere bubble)
    const pulseRingA = new THREE.TorusGeometry(1.0, 0.015, 14, 96);
    const pulseRingB = new THREE.TorusGeometry(1.0, 0.01, 12, 84);
    const hitSphere = new THREE.SphereGeometry(1.24, 16, 16);

    // Slowly moving internal energy particles inside the crystal chamber
    const motesGeom = new THREE.BufferGeometry();
    const positions = new Float32Array(internalMoteCount * 3);
    const aRadius = new Float32Array(internalMoteCount);
    const aAngle = new Float32Array(internalMoteCount);
    const aSpeed = new Float32Array(internalMoteCount);
    const aTiltX = new Float32Array(internalMoteCount);
    const aTiltZ = new Float32Array(internalMoteCount);
    const aSize = new Float32Array(internalMoteCount);
    const aPhase = new Float32Array(internalMoteCount);
    const aColorMix = new Float32Array(internalMoteCount);

    const frac = (v) => v - Math.floor(v);
    for (let i = 0; i < internalMoteCount; i++) {
      const s = (i + 1) * 1.46557123;
      aRadius[i] = 0.28 + frac(s * 3.7) * 0.42;
      aAngle[i] = frac(s * 11.3) * Math.PI * 2;
      aSpeed[i] = (0.18 + frac(s * 5.9) * 0.22) * (i % 2 === 0 ? 1 : -1);
      aTiltX[i] = (frac(s * 7.1) - 0.5) * Math.PI;
      aTiltZ[i] = (frac(s * 9.3) - 0.5) * Math.PI;
      aSize[i] = 0.7 + frac(s * 13.1) * 0.9;
      aPhase[i] = frac(s * 17.7) * Math.PI * 2;
      aColorMix[i] = frac(s * 19.9);
    }

    motesGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    motesGeom.setAttribute("aRadius", new THREE.BufferAttribute(aRadius, 1));
    motesGeom.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
    motesGeom.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
    motesGeom.setAttribute("aTiltX", new THREE.BufferAttribute(aTiltX, 1));
    motesGeom.setAttribute("aTiltZ", new THREE.BufferAttribute(aTiltZ, 1));
    motesGeom.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
    motesGeom.setAttribute("aPhase", new THREE.BufferAttribute(aPhase, 1));
    motesGeom.setAttribute("aColorMix", new THREE.BufferAttribute(aColorMix, 1));

    return {
      outerCrystal,
      innerRefractionWall,
      innerGeometricPrism,
      plasmaSphere,
      innerSingularity,
      auraSphere,
      internalCollar,
      emitterHousing,
      emitterLens,
      pulseRingA,
      pulseRingB,
      hitSphere,
      motesGeom,
    };
  }, [internalMoteCount, plasmaSegments]);

  const materials = useMemo(() => {
    // 4. Procedural animated energy shader (contained plasma)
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
      depthWrite: false,
    });

    // 5. Controlled inner pinpoint energy source
    const innerSourceMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#b8f4ff"),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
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

    // 3. Slowly moving internal energy particles
    const motesMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uHover: { value: 0 },
        uPulse: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorCyan: { value: COLOR_CYAN },
        uColorViolet: { value: COLOR_VIOLET },
        uIsLight: { value: isLight ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    // 1. Outer transparent optical crystal/sapphire dome with thickness & layered reflections
    const outerCrystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(isLight ? "#cbd5e1" : "#dbeafe"),
      transparent: true,
      opacity: isHighTier ? 0.22 : 0.2,
      roughness: 0.9,
      roughnessMap: textures.crystalRoughness,
      metalness: 0.04,
      ior: 1.76,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: isHighTier ? 0.35 : 0.15,
      iridescenceIOR: 1.38,
      envMapIntensity: 2.4,
      flatShading: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    // Inner wall reflection layer to convey real glass wall thickness & internal reflections
    const innerWallMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#93c5fd"),
      transparent: true,
      opacity: 0.11,
      roughness: 0.08,
      metalness: 0.08,
      ior: 1.65,
      clearcoat: 0.9,
      envMapIntensity: 1.9,
      flatShading: true,
      depthWrite: false,
      side: THREE.BackSide,
    });

    // 2. Internal refractive prism lattice (subtle dark sapphire)
    const innerPrismMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#6366f1"),
      transparent: true,
      opacity: 0.14,
      roughness: 0.09,
      metalness: 0.18,
      clearcoat: 1.0,
      envMapIntensity: 2.0,
      flatShading: true,
      depthWrite: false,
    });

    // Internal brushed dark titanium containment iris
    const internalTitaniumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#3c4558"),
      metalness: 0.92,
      roughness: 0.85,
      normalMap: textures.titanium.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: textures.titanium.roughnessMap,
      envMapIntensity: 1.6,
    });

    const internalOpticMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#06374b"),
      emissive: new THREE.Color("#00E5FF"),
      emissiveIntensity: 1.25,
      roughness: 0.12,
      metalness: 0.2,
    });

    const pulseRingAMat = new THREE.ShaderMaterial({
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

    const pulseRingBMat = new THREE.ShaderMaterial({
      vertexShader: PULSE_WAVE_VERTEX,
      fragmentShader: PULSE_WAVE_FRAGMENT,
      uniforms: {
        uProgress: { value: 1 },
        uColorCyan: { value: COLOR_VIOLET },
        uColorViolet: { value: COLOR_CYAN },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    return {
      plasmaMat,
      innerSourceMat,
      auraMat,
      motesMat,
      outerCrystalMat,
      innerWallMat,
      innerPrismMat,
      internalTitaniumMat,
      internalOpticMat,
      pulseRingAMat,
      pulseRingBMat,
      hitMat,
    };
  }, [isHighTier, isLight, textures]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      textures.titanium.normalMap.dispose();
      textures.titanium.roughnessMap.dispose();
      textures.crystalRoughness.dispose();
    };
  }, [geometries, materials, textures]);

  const observedPulseCount = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (pulseSignalRef.current.count !== observedPulseCount.current) {
      observedPulseCount.current = pulseSignalRef.current.count;
      pulseWaveProgress.current = 0;
    }

    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 5.5));

    if (pulseWaveProgress.current < 1) {
      pulseWaveProgress.current = Math.min(1, pulseWaveProgress.current + dt * 0.95);
    }

    const pulseEnvelope = pulseSignalRef.current.strength;

    // Update contained shader uniforms
    materials.plasmaMat.uniforms.uTime.value = t;
    materials.plasmaMat.uniforms.uHover.value = hoverSmooth.current;
    materials.plasmaMat.uniforms.uPulse.value = pulseEnvelope;

    materials.auraMat.uniforms.uTime.value = t;
    materials.auraMat.uniforms.uHover.value = hoverSmooth.current;
    materials.auraMat.uniforms.uPulse.value = pulseEnvelope;

    materials.motesMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    materials.motesMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    materials.motesMat.uniforms.uHover.value = hoverSmooth.current;
    materials.motesMat.uniforms.uPulse.value = pulseEnvelope;

    materials.innerSourceMat.opacity = 0.72 + hoverSmooth.current * 0.18 + pulseEnvelope * 0.25;
    materials.internalOpticMat.emissiveIntensity = 1.15 + hoverSmooth.current * 0.65 + pulseEnvelope * 1.45;

    // Refined dual orthogonal harmonic pulse rings (no bloated sphere)
    const p = pulseWaveProgress.current;
    materials.pulseRingAMat.uniforms.uProgress.value = p;
    materials.pulseRingBMat.uniforms.uProgress.value = Math.min(1, Math.max(0, (p - 0.12) / 0.88));

    if (pulseRingARef.current && pulseRingBRef.current) {
      const activeA = p < 0.98;
      const activeB = p > 0.12 && p < 0.99;
      pulseRingARef.current.visible = activeA;
      pulseRingBRef.current.visible = activeB;

      if (activeA) {
        const easeA = 1 - Math.pow(1 - p, 3);
        pulseRingARef.current.scale.setScalar(0.95 + easeA * 1.55);
        pulseRingARef.current.rotation.x = Math.PI * 0.38 + p * 0.32;
        pulseRingARef.current.rotation.y = p * 0.55;
      }
      if (activeB) {
        const pB = (p - 0.12) / 0.88;
        const easeB = 1 - Math.pow(1 - pB, 3);
        pulseRingBRef.current.scale.setScalar(0.92 + easeB * 1.38);
        pulseRingBRef.current.rotation.x = -Math.PI * 0.32 - pB * 0.28;
        pulseRingBRef.current.rotation.z = pB * 0.45;
      }
    }

    if (reducedMotion) return;

    const spinScale = 1 + hoverSmooth.current * 0.25 + pulseEnvelope * 0.75;

    // Smooth, weighted horological core rotation & gentle energy breathing
    if (outerCrystalRef.current) {
      outerCrystalRef.current.rotation.y += dt * 0.12 * spinScale;
      outerCrystalRef.current.rotation.x += dt * 0.05 * spinScale;
      const breath = 1 + Math.sin(t * 1.4) * 0.008 + hoverSmooth.current * 0.02 + pulseEnvelope * 0.035;
      outerCrystalRef.current.scale.setScalar(breath);
    }

    if (innerLatticeRef.current) {
      innerLatticeRef.current.rotation.y -= dt * 0.2 * spinScale;
      innerLatticeRef.current.rotation.z += dt * 0.1 * spinScale;
    }

    if (cageRef.current) {
      cageRef.current.rotation.y += dt * 0.09 * spinScale;
      cageRef.current.rotation.z -= dt * 0.04 * spinScale;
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

  // Four precision inward-facing internal focusing emitters
  const internalEmitters = useMemo(
    () => [
      { pos: [0, 0.78, 0], rot: [0, 0, 0] },
      { pos: [0, -0.78, 0], rot: [Math.PI, 0, 0] },
      { pos: [0.78, 0, 0], rot: [0, 0, -Math.PI / 2] },
      { pos: [-0.78, 0, 0], rot: [0, 0, Math.PI / 2] },
    ],
    []
  );

  return (
    <group>
      {/* Interactive Raycast Hitbox */}
      <mesh
        geometry={geometries.hitSphere}
        material={materials.hitMat}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      {/* 5. Controlled Bright Focal Energy Source */}
      <mesh geometry={geometries.innerSingularity} material={materials.innerSourceMat} />

      {/* 4. Contained Procedural Swirling Energy Shader */}
      <mesh geometry={geometries.plasmaSphere} material={materials.plasmaMat} />

      {/* Subtle Internal Volumetric Scatter */}
      <mesh geometry={geometries.auraSphere} material={materials.auraMat} />

      {/* 3. Slowly Moving Internal Energy Particles */}
      <points ref={innerMotesRef} geometry={geometries.motesGeom} material={materials.motesMat} frustumCulled={false} />

      {/* 2. Internal Machined Titanium Containment Iris & Geometric Prism */}
      <mesh ref={innerLatticeRef} geometry={geometries.innerGeometricPrism} material={materials.innerPrismMat} />
      <group ref={cageRef}>
        <mesh geometry={geometries.internalCollar} material={materials.internalTitaniumMat} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geometries.internalCollar} material={materials.internalTitaniumMat} rotation={[0, Math.PI / 3, 0]} />
        {internalEmitters.map((em, idx) => (
          <group key={idx} position={em.pos} rotation={em.rot}>
            <mesh geometry={geometries.emitterHousing} material={materials.internalTitaniumMat} />
            <mesh geometry={geometries.emitterLens} material={materials.internalOpticMat} position={[0, -0.075, 0]} />
          </group>
        ))}
      </group>

      {/* 1. Outer Precision-Cut Transparent Crystal Shell (with inner wall thickness layer) */}
      <group ref={outerCrystalRef}>
        <mesh geometry={geometries.innerRefractionWall} material={materials.innerWallMat} />
        <mesh geometry={geometries.outerCrystal} material={materials.outerCrystalMat} />
      </group>

      {/* Sophisticated Harmonic Pulse Wave Rings */}
      <mesh ref={pulseRingARef} geometry={geometries.pulseRingA} material={materials.pulseRingAMat} visible={false} />
      <mesh ref={pulseRingBRef} geometry={geometries.pulseRingB} material={materials.pulseRingBMat} visible={false} />
    </group>
  );
}
