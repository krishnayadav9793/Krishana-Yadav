import * as THREE from "three";

/**
 * Deterministic PRNG so procedural metal grain, machining marks, and micro-scratches
 * remain consistent across renders without random flicker.
 */
function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Converts a 2D grayscale height canvas into a tangent-space NormalMap texture.
 */
function heightCanvasToNormalTexture(heightCanvas, strength = 1.6, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d");
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const dstCtx = normalCanvas.getContext("2d");
  const dstImg = dstCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const l = sample(x - 1, y);
      const bl = sample(x - 1, y + 1);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      const tr = sample(x + 1, y - 1);
      const r = sample(x + 1, y);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = dz * invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);

  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates brushed dark titanium maps:
 * - Fine directional machining marks
 * - Subtle micro-scratches & roughness variation
 * - Precision panel seam grooves
 */
export function createBrushedTitaniumMaps(repeatX = 6, repeatY = 1) {
  const size = 256;
  const rng = createRng(4207);

  // Height map for brushed grain + seam grooves
  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext("2d");

  hCtx.fillStyle = "rgb(128,128,128)";
  hCtx.fillRect(0, 0, size, size);

  // Fine directional lathe/brush streaks
  for (let i = 0; i < 1600; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const len = 24 + rng() * 96;
    const v = Math.round(112 + rng() * 34);
    hCtx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    hCtx.lineWidth = 0.6 + rng() * 0.9;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + len, y + (rng() - 0.5) * 0.6);
    hCtx.stroke();
  }

  // Subtle micro-scratches for tactile realism
  for (let i = 0; i < 48; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const angle = (rng() - 0.5) * 0.55;
    const len = 8 + rng() * 24;
    hCtx.strokeStyle = "rgba(86,86,86,0.28)";
    hCtx.lineWidth = 0.55;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    hCtx.stroke();
  }

  // Machined panel seam lines
  hCtx.fillStyle = "rgba(62,62,62,0.55)";
  hCtx.fillRect(0, 0, 2, size);
  hCtx.fillRect(size * 0.5, 0, 1.5, size);

  // Roughness map (dark titanium ~ 0.24 - 0.42)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");
  rCtx.fillStyle = "rgb(78,78,78)"; // ~0.30 base roughness
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const len = 20 + rng() * 80;
    const v = Math.round(58 + rng() * 48);
    rCtx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    rCtx.lineWidth = 0.7 + rng() * 0.8;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + len, y);
    rCtx.stroke();
  }

  // Subtle darker oxidized sheen inside panel seams
  rCtx.fillStyle = "rgba(135,135,135,0.45)";
  rCtx.fillRect(0, 0, 2, size);
  rCtx.fillRect(size * 0.5, 0, 1.5, size);

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.35, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 8;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

/**
 * Generates polished dark chrome maps with engraved precision tick marks & radial grooves.
 */
export function createPolishedChromeMaps(repeatX = 12, repeatY = 1) {
  const size = 256;
  const rng = createRng(9001);

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext("2d");

  hCtx.fillStyle = "rgb(132,132,132)";
  hCtx.fillRect(0, 0, size, size);

  // Subtle lathe-turned polish streaks
  for (let i = 0; i < 650; i++) {
    const y = rng() * size;
    const v = Math.round(124 + rng() * 16);
    hCtx.strokeStyle = `rgba(${v},${v},${v},0.22)`;
    hCtx.lineWidth = 0.6;
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.lineTo(size, y);
    hCtx.stroke();
  }

  // Engraved precision horological/telemetry graduation ticks along rim
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * size;
    const isMajor = i % 4 === 0;
    hCtx.fillStyle = "rgba(70,70,70,0.65)";
    hCtx.fillRect(x, isMajor ? 82 : 96, isMajor ? 2.2 : 1.3, isMajor ? 34 : 20);
  }

  // Roughness map (polished chrome ~ 0.08 - 0.18 with matte engraved grooves)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");
  rCtx.fillStyle = "rgb(30,30,30)"; // ~0.12 ultra-sleek dark chrome
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 400; i++) {
    const y = rng() * size;
    const v = Math.round(22 + rng() * 24);
    rCtx.strokeStyle = `rgba(${v},${v},${v},0.25)`;
    rCtx.lineWidth = 0.6;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();
  }

  // Matte engraved ticks catch light differently
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * size;
    const isMajor = i % 4 === 0;
    rCtx.fillStyle = "rgba(115,115,115,0.65)";
    rCtx.fillRect(x, isMajor ? 82 : 96, isMajor ? 2.2 : 1.3, isMajor ? 34 : 20);
  }

  const normalMap = heightCanvasToNormalTexture(heightCanvas, 1.1, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 8;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

/**
 * Generates ultra-subtle optical crystal micro-variation roughness map.
 */
export function createCrystalRoughnessMap() {
  const size = 128;
  const rng = createRng(7719);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgb(14,14,14)"; // ~0.055 polished optical sapphire
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 14;
    const v = Math.round(10 + rng() * 18);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${v},${v},${v},0.16)`);
    grad.addColorStop(1, "rgba(14,14,14,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
