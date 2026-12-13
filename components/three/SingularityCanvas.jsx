"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import ReactorCore from "./ReactorCore";
import OrbitalRings from "./OrbitalRings";
import CrystalFragments from "./CrystalFragments";
import EnergyParticles from "./EnergyParticles";
import SingularityEnvironment from "./SingularityEnvironment";

function ReactorRig({
  tier,
  reducedMotion,
  isLight,
  pointerRef,
  hoverRef,
  pulseSignalRef,
  onHoverChange,
  onTriggerPulse,
}) {
  const reactorRootRef = useRef(null);
  const { camera, size } = useThree();
  const baseZRef = useRef(7.2);

  // Responsive camera framing so the entire reactor & halo stay unclipped on all viewports
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const baseZ = aspect < 0.85 ? 10.2 : aspect < 1.05 ? 9.3 : 8.5;
    baseZRef.current = baseZ;
  }, [size.width, size.height]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Exponential decay for click-triggered energy pulse
    if (pulseSignalRef.current.strength > 0.001) {
      pulseSignalRef.current.strength *= Math.exp(-dt * 2.6);
    } else {
      pulseSignalRef.current.strength = 0;
    }

    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    // Smooth camera cursor tracking
    const targetCamX = px * 0.72;
    const targetCamY = py * 0.52;
    const targetCamZ = baseZRef.current - (hoverRef.current ? 0.25 : 0) - pulseSignalRef.current.strength * 0.22;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 1 - Math.exp(-dt * 4.5));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 1 - Math.exp(-dt * 4.5));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 1 - Math.exp(-dt * 4.5));
    camera.lookAt(0, 0, 0);

    // Reactor root continuous rotation, gentle levitation & magnetic mouse influence
    if (reactorRootRef.current) {
      if (reducedMotion) {
        reactorRootRef.current.rotation.y = px * 0.25;
        reactorRootRef.current.rotation.x = -py * 0.18;
        reactorRootRef.current.position.y = 0;
      } else {
        const pulse = pulseSignalRef.current.strength;
        const targetRotX = -py * 0.34 + Math.sin(t * 0.45) * 0.08;
        const targetRotZ = -px * 0.14 + Math.cos(t * 0.35) * 0.05;

        reactorRootRef.current.rotation.y += dt * (0.14 + pulse * 0.45);
        reactorRootRef.current.rotation.x = THREE.MathUtils.lerp(
          reactorRootRef.current.rotation.x,
          targetRotX,
          1 - Math.exp(-dt * 4)
        );
        reactorRootRef.current.rotation.z = THREE.MathUtils.lerp(
          reactorRootRef.current.rotation.z,
          targetRotZ,
          1 - Math.exp(-dt * 4)
        );

        // Subtle continuous floating levitation
        reactorRootRef.current.position.y = Math.sin(t * 1.15) * 0.09;
      }
    }
  });

  return (
    <>
      <SingularityEnvironment
        isLight={isLight}
        hoverRef={hoverRef}
        pulseSignalRef={pulseSignalRef}
      />

      <group ref={reactorRootRef}>
        <ReactorCore
          tier={tier}
          reducedMotion={reducedMotion}
          isLight={isLight}
          pulseSignalRef={pulseSignalRef}
          hoverRef={hoverRef}
          onHoverChange={onHoverChange}
          onTriggerPulse={onTriggerPulse}
        />

        <OrbitalRings
          tier={tier}
          reducedMotion={reducedMotion}
          pulseSignalRef={pulseSignalRef}
          hoverRef={hoverRef}
        />

        <CrystalFragments
          tier={tier}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
          pulseSignalRef={pulseSignalRef}
        />

        <EnergyParticles
          tier={tier}
          reducedMotion={reducedMotion}
          isLight={isLight}
          pointerRef={pointerRef}
          hoverRef={hoverRef}
          pulseSignalRef={pulseSignalRef}
        />
      </group>
    </>
  );
}

export default function SingularityCanvas({
  tier = "high",
  reducedMotion = false,
  isLight = false,
  onPulseTriggered,
  onCoreHoverState,
}) {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const hoverRef = useRef(false);
  const pulseSignalRef = useRef({ count: 0, strength: 0 });

  const initialMaxDpr = tier === "high" ? 1.5 : tier === "medium" ? 1.3 : 1.1;
  const [dpr, setDpr] = useState(initialMaxDpr);
  const [isVisible, setIsVisible] = useState(true);

  // Sync dpr if tier changes
  useEffect(() => {
    setDpr(tier === "high" ? 1.5 : tier === "medium" ? 1.3 : 1.1);
  }, [tier]);

  // Pause WebGL render loop when off-screen or browser tab is hidden to save GPU/battery
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let inViewport = true;
    const syncVisibility = () => {
      setIsVisible(inViewport && !document.hidden);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          inViewport = entries[0].isIntersecting;
          syncVisibility();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  const handleHoverChange = useCallback(
    (hovered) => {
      hoverRef.current = hovered;
      onCoreHoverState?.(hovered);
    },
    [onCoreHoverState]
  );

  const handleTriggerPulse = useCallback(() => {
    pulseSignalRef.current.count += 1;
    pulseSignalRef.current.strength = 1.0;
    onPulseTriggered?.();
  }, [onPulseTriggered]);

  // Global mouse & touch tracking for smooth camera & crystal response without React re-renders
  useEffect(() => {
    const updateFromClientXY = (clientX, clientY) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);

      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1.35, 1.35);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1.35, 1.35);
    };

    const onPointerMove = (e) => {
      updateFromClientXY(e.clientX, e.clientY);
    };

    const onTouchMove = (e) => {
      if (e.touches && e.touches.length > 0) {
        updateFromClientXY(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchStart = (e) => {
      if (e.touches && e.touches.length > 0) {
        updateFromClientXY(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchStart);
      document.body.style.cursor = "auto";
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full touch-pan-y select-none [mask-image:radial-gradient(closest-side,black_82%,transparent_100%)] [-webkit-mask-image:radial-gradient(closest-side,black_82%,transparent_100%)]"
      role="img"
      aria-label="Project Singularity interactive 3D energy reactor"
    >
      <Canvas
        frameloop={isVisible ? "always" : "never"}
        dpr={[1, dpr]}
        camera={{ position: [0, 0, 8.5], fov: 42, near: 0.1, far: 100 }}
        gl={{
          alpha: true,
          antialias: tier !== "low",
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isLight ? 1.05 : 1.16,
        }}
        style={{ background: "transparent", width: "100%", height: "100%" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        onPointerMissed={() => {
          if (hoverRef.current) {
            handleHoverChange(false);
          }
        }}
      >
        <PerformanceMonitor
          ms={250}
          iterations={6}
          onDecline={() => {
            setDpr((prev) => Math.max(1, Number((prev - 0.2).toFixed(2))));
          }}
        />

        <ReactorRig
          tier={tier}
          reducedMotion={reducedMotion}
          isLight={isLight}
          pointerRef={pointerRef}
          hoverRef={hoverRef}
          pulseSignalRef={pulseSignalRef}
          onHoverChange={handleHoverChange}
          onTriggerPulse={handleTriggerPulse}
        />
      </Canvas>
    </div>
  );
}
