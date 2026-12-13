"use client";

import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

export default function SingularityEnvironment({
  isLight = false,
  hoverRef,
  pulseSignalRef,
}) {
  const cyanLightRef = useRef(null);
  const violetLightRef = useRef(null);
  const hoverSmooth = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 6));
    const pulse = pulseSignalRef.current.strength;

    if (cyanLightRef.current) {
      cyanLightRef.current.intensity = 4.6 + hoverSmooth.current * 4.5 + pulse * 10.0;
    }
    if (violetLightRef.current) {
      violetLightRef.current.intensity = 4.0 + hoverSmooth.current * 4.0 + pulse * 9.0;
    }
  });

  return (
    <>
      {/* Procedural Studio & Sci-Fi HDR Environment for Metallic & Crystal Reflections */}
      <Environment resolution={128} frames={1}>
        <group>
          {/* Crisp overhead silver softbox */}
          <Lightformer
            form="rect"
            intensity={3.6}
            color="#f8fafc"
            position={[0, 5, 2]}
            rotation={[Math.PI / 2.2, 0, 0]}
            scale={[9, 3, 1]}
          />
          {/* Left electric cyan specular strip */}
          <Lightformer
            form="rect"
            intensity={4.5}
            color="#00E5FF"
            position={[-5, 1.2, 2.5]}
            rotation={[0, Math.PI / 2.5, 0]}
            scale={[6, 2.2, 1]}
          />
          {/* Right neon violet rim strip */}
          <Lightformer
            form="rect"
            intensity={4.2}
            color="#8B5CF6"
            position={[5, -0.8, 2.5]}
            rotation={[0, -Math.PI / 2.4, 0]}
            scale={[6, 2.4, 1]}
          />
          {/* Back cool silver rim ring */}
          <Lightformer
            form="ring"
            intensity={2.8}
            color="#e2e8f0"
            position={[0, 1.5, -5]}
            scale={[7, 7, 1]}
          />
          {/* Deep purple under-fill */}
          <Lightformer
            form="circle"
            intensity={2.4}
            color="#5B21B6"
            position={[0, -5, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[8, 8, 1]}
          />
        </group>
      </Environment>

      {/* Key, Rim & Dynamic Reactor Lights */}
      <ambientLight intensity={isLight ? 0.65 : 0.3} color="#cbd5e1" />

      <directionalLight position={[4.5, 5.5, 4.5]} intensity={isLight ? 1.9 : 1.55} color="#f8fafc" />
      <directionalLight position={[-4.5, -3.0, -3.5]} intensity={1.25} color="#8B5CF6" />
      <directionalLight position={[0.5, 4.0, -4.5]} intensity={1.35} color="#00E5FF" />

      {/* Core-Coupled Reactive Point Lights */}
      <pointLight
        ref={cyanLightRef}
        position={[0.25, 0.25, 0.5]}
        color="#00E5FF"
        intensity={4.6}
        distance={9}
        decay={2}
      />
      <pointLight
        ref={violetLightRef}
        position={[-0.25, -0.25, -0.4]}
        color="#8B5CF6"
        intensity={4.0}
        distance={9}
        decay={2}
      />
    </>
  );
}
