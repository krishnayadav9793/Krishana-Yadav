"use client";

import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

export default function SingularityEnvironment({
  tier = "high",
  isLight = false,
  hoverRef,
  pulseSignalRef,
}) {
  const cyanLightRef = useRef(null);
  const violetLightRef = useRef(null);
  const hoverSmooth = useRef(0);
  const enableShadows = tier !== "low";
  const envResolution = tier === "high" ? 256 : 128;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetHover = hoverRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(hoverSmooth.current, targetHover, 1 - Math.exp(-dt * 4.5));
    const pulse = pulseSignalRef.current.strength;

    if (cyanLightRef.current) {
      cyanLightRef.current.intensity = 2.8 + hoverSmooth.current * 2.4 + pulse * 5.2;
    }
    if (violetLightRef.current) {
      violetLightRef.current.intensity = 2.4 + hoverSmooth.current * 2.0 + pulse * 4.6;
    }
  });

  return (
    <>
      {/* High-Contrast Watch/Automotive Studio Reflection Rig with Dark Negative Fill */}
      <Environment resolution={envResolution} frames={1}>
        <group>
          {/* Large overhead softbox strip for crisp metallic specular ribbons */}
          <Lightformer
            form="rect"
            intensity={4.2}
            color="#f8fafc"
            position={[0.8, 5.5, 2.5]}
            rotation={[Math.PI / 2.3, 0, 0.2]}
            scale={[10, 2.2, 1]}
          />
          {/* Secondary narrow top-left studio kick */}
          <Lightformer
            form="rect"
            intensity={3.0}
            color="#e2e8f0"
            position={[-4.5, 4.2, 1.5]}
            rotation={[Math.PI / 3, 0.5, 0]}
            scale={[4.5, 1.2, 1]}
          />
          {/* Focused cyan rim strip */}
          <Lightformer
            form="rect"
            intensity={3.4}
            color="#00E5FF"
            position={[-5.5, 1.2, -1.5]}
            rotation={[0, Math.PI / 2.2, 0]}
            scale={[6, 1.4, 1]}
          />
          {/* Restrained violet accent bounce */}
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#8B5CF6"
            position={[5.2, -1.2, -1.5]}
            rotation={[0, -Math.PI / 2.2, 0]}
            scale={[5.5, 1.6, 1]}
          />
          {/* Subtle front-bottom fill reflector */}
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#94a3b8"
            position={[0, -4.8, 3.2]}
            rotation={[-Math.PI / 2.4, 0, 0]}
            scale={[7, 2.5, 1]}
          />
          {/* Back thin specular hairline */}
          <Lightformer
            form="ring"
            intensity={1.6}
            color="#cbd5e1"
            position={[0, 1.2, -5.8]}
            scale={[6.5, 6.5, 1]}
          />
        </group>
      </Environment>

      {/* Studio Illumination: Soft Key + Cool Fill + Cyan Rim + Restrained Violet Accent */}
      <ambientLight intensity={isLight ? 0.5 : 0.18} color="#94a3b8" />

      {/* Large Soft Key Light (casts subtle self-shadows across rings & brackets) */}
      <directionalLight
        position={[4.2, 5.8, 5.2]}
        intensity={isLight ? 1.85 : 1.45}
        color="#f8fafc"
        castShadow={enableShadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0006}
      />

      {/* Subtle Cool Fill */}
      <directionalLight position={[-4.8, -1.5, 3.8]} intensity={isLight ? 0.75 : 0.45} color="#94a3b8" />

      {/* Cyan Rim Light for clean separation against dark background */}
      <directionalLight position={[-3.2, 3.8, -5.2]} intensity={1.3} color="#00E5FF" />

      {/* Restrained Violet Accent Light */}
      <directionalLight position={[4.0, -4.2, -3.8]} intensity={0.85} color="#8B5CF6" />

      {/* Core-Coupled Reactive Interior Point Lights */}
      <pointLight
        ref={cyanLightRef}
        position={[0.2, 0.2, 0.45]}
        color="#00E5FF"
        intensity={2.8}
        distance={7.5}
        decay={2}
      />
      <pointLight
        ref={violetLightRef}
        position={[-0.2, -0.2, -0.35]}
        color="#8B5CF6"
        intensity={2.4}
        distance={7.5}
        decay={2}
      />
    </>
  );
}
