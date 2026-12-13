"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const SingularityCanvas = dynamic(() => import("./three/SingularityCanvas"), {
  ssr: false,
  loading: () => <SingularityPlaceholder />,
});

function SingularityPlaceholder() {
  return (
    <div className="w-full h-full flex items-center justify-center pointer-events-none select-none">
      <div className="relative w-44 h-44 sm:w-56 sm:h-56 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-cyan-400/25 animate-spin [animation-duration:8s]" />
        <div className="absolute inset-4 rounded-full border border-violet-500/30 animate-spin [animation-duration:5s] [animation-direction:reverse]" />
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-400/40 via-violet-500/45 to-purple-800/50 blur-md animate-pulse" />
      </div>
    </div>
  );
}

function detectDeviceTier() {
  if (typeof window === "undefined") return "medium";

  const isMobileViewport = window.innerWidth < 768;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;

  // Inspect WebGL renderer string for software rasterizers or weak GPUs
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return "none";

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || "").toLowerCase();
      if (renderer.includes("swiftshader") || renderer.includes("llvmpipe") || renderer.includes("software")) {
        return "low";
      }
    }
  } catch {
    return "none";
  }

  if (isMobileViewport || isCoarsePointer || cores <= 2 || memory <= 2) {
    return "low";
  }
  if (cores <= 4 || memory <= 4 || window.innerWidth < 1024) {
    return "medium";
  }
  return "high";
}

export default function ThreeScene() {
  const [tier, setTier] = useState("medium");
  const [webglSupported, setWebglSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isLight, setIsLight] = useState(false);
  const [isCoreHovered, setIsCoreHovered] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    const detected = detectDeviceTier();
    if (detected === "none") {
      setWebglSupported(false);
    } else {
      setWebglSupported(true);
      setTier(detected);
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e) => setReducedMotion(e.matches);
    motionQuery.addEventListener?.("change", onMotionChange);

    const syncTheme = () => {
      setIsLight(document.documentElement.classList.contains("light"));
    };
    syncTheme();

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const onResize = () => {
      const nextTier = detectDeviceTier();
      if (nextTier !== "none") {
        setTier(nextTier);
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      motionQuery.removeEventListener?.("change", onMotionChange);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  if (!webglSupported) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="relative w-48 h-48 sm:w-60 sm:h-60 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-cyan-400/40 rotate-12" />
          <div className="absolute inset-4 rounded-full border border-violet-500/45 -rotate-45" />
          <div className="absolute inset-9 rounded-full border border-cyan-300/30 rotate-45" />
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-purple-800 shadow-[0_0_50px_rgba(0,229,255,0.45)] animate-pulse" />
        </div>
        <p className="mt-4 font-mono text-[11px] tracking-widest uppercase text-slate-500 dark:text-neutral-400">
          PROJECT SINGULARITY // STATIC CORE
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[350px] sm:h-[440px] md:h-[500px] lg:h-[560px] xl:h-[600px] flex items-center justify-center overflow-visible">
      {/* Subtle transparent-blended atmospheric core aura behind canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[68%] h-[68%] rounded-full bg-[radial-gradient(circle,rgba(0,229,255,0.12)_0%,rgba(139,92,246,0.10)_42%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(0,229,255,0.16)_0%,rgba(139,92,246,0.14)_45%,transparent_72%)] blur-2xl transition-transform duration-500"
        style={{
          transform: isCoreHovered ? "scale(1.12)" : "scale(1)",
        }}
      />

      <SingularityCanvas
        tier={tier}
        reducedMotion={reducedMotion}
        isLight={isLight}
        onCoreHoverState={setIsCoreHovered}
        onPulseTriggered={() => setPulseCount((c) => c + 1)}
      />

      {/* Minimal non-intrusive interactive micro-cue */}
      <div className="pointer-events-none absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 rounded-full bg-white/60 dark:bg-[#050510]/55 backdrop-blur-md border border-slate-300/50 dark:border-white/10 text-[10px] font-mono tracking-wider text-slate-600 dark:text-neutral-300 transition-all duration-300 opacity-75">
        <span
          className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
            isCoreHovered
              ? "bg-cyan-400 shadow-[0_0_8px_#00E5FF]"
              : "bg-violet-400 shadow-[0_0_6px_#8B5CF6]"
          }`}
        />
        <span className="whitespace-nowrap">
          {isCoreHovered
            ? "CORE CHARGED • CLICK TO PULSE"
            : pulseCount > 0
            ? "SINGULARITY PULSE EMITTED"
            : "CLICK CORE TO PULSE"}
        </span>
      </div>
    </div>
  );
}
