/**
 * Custom GLSL shaders for PROJECT SINGULARITY.
 * Engineered for physically evocative volumetric plasma, Fresnel containment fields,
 * click-triggered shockwaves, and GPU-accelerated orbital energy particles.
 */

const SIMPLEX_NOISE_GLSL = /* glsl */ `
  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }
  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    for (int i = 0; i < 4; i++) {
      value += amp * snoise(p * freq);
      freq *= 2.05;
      amp *= 0.5;
    }
    return value;
  }
`;

export const ENERGY_CORE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uPulse;

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;
  varying float vDisplacement;

  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 p = position;
    float t = uTime * (0.65 + uHover * 0.45);

    // Subtle organic magnetic compression & plasma turbulence
    float angle = atan(p.z, p.x) + p.y * 2.2 - t * 1.4;
    vec3 swirlPos = vec3(cos(angle) * length(p.xz), p.y, sin(angle) * length(p.xz));

    float n = snoise(swirlPos * 2.4 + vec3(0.0, -t * 0.9, t * 0.4));
    float ripple = sin(p.y * 9.0 - uTime * 5.0) * 0.025 * uPulse;
    float disp = n * (0.045 + uHover * 0.025 + uPulse * 0.09) + ripple;

    vec3 displaced = position + normal * disp;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vec4 mvPosition = viewMatrix * worldPos;

    vDisplacement = disp;
    vPosition = displaced;
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const ENERGY_CORE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uPulse;
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;
  uniform vec3 uColorDeep;

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;
  varying float vDisplacement;

  ${SIMPLEX_NOISE_GLSL}

  void main() {
    vec3 viewDir = normalize(vViewDir);
    vec3 normal = normalize(vNormal);
    float ndotv = clamp(dot(normal, viewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.4);

    // Swirling vortex domain warping in 3D space
    float t = uTime * (0.55 + uHover * 0.35 + uPulse * 0.8);
    float twist = length(vPosition.xz) * 2.5 - t * 1.2;
    mat2 rot = mat2(cos(twist), -sin(twist), sin(twist), cos(twist));
    vec3 warped = vPosition;
    warped.xz = rot * warped.xz;

    float q = fbm(warped * 2.3 + vec3(0.0, -t * 0.7, t * 0.3));
    float r = fbm(warped * 3.8 + vec3(q * 1.8, t * 0.6, -q * 1.4));
    float plasma = clamp(0.5 + 0.5 * r, 0.0, 1.0);

    // Filaments of high-temperature electric cyan cutting through violet plasma
    float filament = smoothstep(0.58, 0.92, plasma + vDisplacement * 3.5);
    float coreHeat = pow(ndotv, 1.8) * 0.55 + filament * 0.85;

    vec3 col = mix(uColorDeep, uColorViolet, smoothstep(0.18, 0.68, plasma));
    col = mix(col, uColorCyan, filament);

    // Hot white-cyan plasma arcs & fresnel containment edge
    vec3 hotWhite = vec3(0.86, 0.98, 1.0);
    col += hotWhite * pow(filament, 2.6) * (0.65 + uHover * 0.55 + uPulse * 1.35);
    col += mix(uColorViolet, uColorCyan, 0.65) * fresnel * (1.25 + uHover * 0.75 + uPulse * 1.4);

    // Brightness boost for HDR bloom without blowing out midtones
    float intensity = 1.15 + uHover * 0.65 + uPulse * 1.65 + coreHeat * 0.45;
    gl_FragColor = vec4(col * intensity, 0.96);
  }
`;

export const AURA_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const AURA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uPulse;
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewDir);
    float ndotv = abs(dot(normal, viewDir));

    // Smooth volumetric falloff that fades cleanly to zero before silhouette edge
    float coreGlow = pow(ndotv, 1.75) * 0.42;
    float rim = pow(1.0 - ndotv, 2.2) * smoothstep(0.02, 0.48, ndotv);
    float wave = 0.5 + 0.5 * sin(vLocalPos.y * 5.5 - uTime * 2.6 + vLocalPos.x * 3.0);

    vec3 col = mix(uColorViolet, uColorCyan, 0.48 + 0.34 * wave + uPulse * 0.25);
    float alpha = (coreGlow + rim * 0.85) * (0.42 + uHover * 0.28 + uPulse * 0.55);

    gl_FragColor = vec4(col * (1.25 + uHover * 0.5 + uPulse * 1.1), clamp(alpha, 0.0, 0.85));
  }
`;

export const PULSE_WAVE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const PULSE_WAVE_FRAGMENT = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float fade = (1.0 - smoothstep(0.12, 0.9, uProgress)) * smoothstep(0.0, 0.08, uProgress);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
    vec3 col = mix(uColorCyan, uColorViolet, uProgress * 0.75);
    float alpha = fade * (0.14 + fresnel * 0.55);
    gl_FragColor = vec4(col * 1.85, clamp(alpha, 0.0, 0.72));
  }
`;

export const PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHover;
  uniform float uPulse;
  uniform vec2 uPointer;

  attribute float aRadius;
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aTiltX;
  attribute float aTiltZ;
  attribute float aSize;
  attribute float aPhase;
  attribute float aColorMix;

  varying float vColorMix;
  varying float vAlpha;

  mat3 rotateX(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
  }

  mat3 rotateZ(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
  }

  void main() {
    float speedBoost = 1.0 + uHover * 0.35 + uPulse * 1.4;
    float angle = aAngle + uTime * aSpeed * speedBoost;

    // Gentle helical breathing + radial pulse surge on core click
    float r = aRadius + sin(uTime * 1.6 + aPhase) * 0.06 + uPulse * 0.34 * sin(aPhase * 2.0 + 1.0);
    float verticalWave = sin(angle * 2.0 + aPhase + uTime * 0.9) * 0.14;

    vec3 orbitPos = vec3(cos(angle) * r, verticalWave, sin(angle) * r);
    orbitPos = rotateZ(aTiltZ) * rotateX(aTiltX) * orbitPos;

    // Subtle magnetic displacement from cursor
    orbitPos.x += uPointer.x * 0.11 * sin(aPhase);
    orbitPos.y += uPointer.y * 0.11 * cos(aPhase);

    vec4 mvPosition = modelViewMatrix * vec4(orbitPos, 1.0);
    float dist = max(-mvPosition.z, 1.0);

    float radialFade = 1.0 - smoothstep(2.45, 3.05, length(orbitPos));
    float twinkle = 0.62 + 0.38 * sin(uTime * 3.2 + aPhase * 4.0);
    vColorMix = aColorMix;
    vAlpha = radialFade * twinkle * (0.72 + uHover * 0.2 + uPulse * 0.35);

    gl_PointSize = aSize * uPixelRatio * (1.0 + uPulse * 0.35) * (76.0 / dist);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;
  uniform float uPulse;
  uniform float uIsLight;

  varying float vColorMix;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp micro-spark core + smooth soft halo
    float core = smoothstep(0.18, 0.0, d);
    float halo = exp(-d * 7.5);
    float shape = core * 0.85 + halo * 0.6;

    vec3 col = mix(uColorCyan, uColorViolet, vColorMix);
    col = mix(col, vec3(0.92, 0.99, 1.0), core * 0.6);

    float boost = mix(1.35, 1.0, uIsLight) + uPulse * 0.65;
    gl_FragColor = vec4(col * boost, clamp(shape * vAlpha, 0.0, 1.0));
  }
`;
