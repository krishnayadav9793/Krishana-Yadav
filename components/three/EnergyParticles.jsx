"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PARTICLE_FRAGMENT, PARTICLE_VERTEX } from "./shaders";

export default function EnergyParticles({
  tier = "high",
  reducedMotion = false,
  isLight = false,
  pointerRef,
  hoverRef,
  pulseSignalRef,
}) {
  const pointsRef = useRef(null);
  const { gl } = useThree();
  const hoverSmooth = useRef(0);
  const pointerSmooth = useRef(new THREE.Vector2(0, 0));

  // Restrained particle density to avoid visual clutter and preserve metallic silhouette
  const count = tier === "high" ? 210 : tier === "medium" ? 140 : 85;

  const { geometry, material } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const aRadius = new Float32Array(count);
    const aAngle = new Float32Array(count);
    const aSpeed = new Float32Array(count);
    const aTiltX = new Float32Array(count);
    const aTiltZ = new Float32Array(count);
    const aSize = new Float32Array(count);
    const aPhase = new Float32Array(count);
    const aColorMix = new Float32Array(count);

    const frac = (v) => v - Math.floor(v);
    for (let i = 0; i < count; i++) {
      const s = (i + 1) * 1.32471795724;
      const band = i % 3;

      if (band === 0) {
        // Close core micro-motes
        aRadius[i] = 1.08 + frac(s * 3.1) * 0.4;
        aSpeed[i] = (0.16 + frac(s * 7.7) * 0.18) * (i % 2 === 0 ? 1 : -1);
        aTiltX[i] = (frac(s * 11.3) - 0.5) * 2.0;
        aTiltZ[i] = (frac(s * 13.7) - 0.5) * 2.0;
      } else if (band === 1) {
        // Orbital trace along primary gimbal ring plane
        aRadius[i] = 1.48 + frac(s * 5.3) * 0.78;
        aSpeed[i] = 0.09 + frac(s * 9.1) * 0.14;
        aTiltX[i] = 0.42 + (frac(s * 4.1) - 0.5) * 0.22;
        aTiltZ[i] = 0.1 + (frac(s * 6.3) - 0.5) * 0.22;
      } else {
        // Orbital trace along inclined chrome gyro ring plane
        aRadius[i] = 1.68 + frac(s * 8.9) * 0.72;
        aSpeed[i] = -(0.08 + frac(s * 3.7) * 0.12);
        aTiltX[i] = 1.02 + (frac(s * 15.1) - 0.5) * 0.24;
        aTiltZ[i] = 0.58 + (frac(s * 17.9) - 0.5) * 0.24;
      }

      aAngle[i] = frac(s * 19.3) * Math.PI * 2;
      aSize[i] = 0.55 + frac(s * 23.7) * 0.75;
      aPhase[i] = frac(s * 29.1) * Math.PI * 2;
      aColorMix[i] = frac(s * 31.3);
    }

    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("aRadius", new THREE.BufferAttribute(aRadius, 1));
    geom.setAttribute("aAngle", new THREE.BufferAttribute(aAngle, 1));
    geom.setAttribute("aSpeed", new THREE.BufferAttribute(aSpeed, 1));
    geom.setAttribute("aTiltX", new THREE.BufferAttribute(aTiltX, 1));
    geom.setAttribute("aTiltZ", new THREE.BufferAttribute(aTiltZ, 1));
    geom.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(aPhase, 1));
    geom.setAttribute("aColorMix", new THREE.BufferAttribute(aColorMix, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uHover: { value: 0 },
        uPulse: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorCyan: { value: new THREE.Color("#00E5FF") },
        uColorViolet: { value: new THREE.Color("#8B5CF6") },
        uIsLight: { value: isLight ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    return { geometry: geom, material: mat };
  }, [count, isLight]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = reducedMotion ? 0 : state.clock.getElapsedTime();

    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 4.5));

    pointerSmooth.current.x = THREE.MathUtils.lerp(pointerSmooth.current.x, pointerRef.current.x, 1 - Math.exp(-dt * 4));
    pointerSmooth.current.y = THREE.MathUtils.lerp(pointerSmooth.current.y, pointerRef.current.y, 1 - Math.exp(-dt * 4));

    material.uniforms.uTime.value = t;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    material.uniforms.uHover.value = hoverSmooth.current;
    material.uniforms.uPulse.value = pulseSignalRef.current.strength;
    material.uniforms.uPointer.value.copy(pointerSmooth.current);
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}
