/**
 * Custom GLSL shaders for PROJECT SINGULARITY.
 * Tuned for restrained, deep volumetric plasma containment, optical Fresnel depth,
 * refined harmonic pulse wave, and fine GPU orbital dust.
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
    float t = uTime * (0.38 + uHover * 0.25);

    // Restrained magnetic surface undulation inside containment chamber
    float angle = atan(p.z, p.x) + p.y * 1.8 - t * 0.9;
    vec3 swirlPos = vec3(cos(angle) * length(p.xz), p.y, sin(angle) * length(p.xz));

    float n = snoise(swirlPos * 2.2 + vec3(0.0, -t * 0.55, t * 0.25));
    float ripple = sin(p.y * 8.0 - uTime * 3.8) * 0.012 * uPulse;
    float disp = n * (0.022 + uHover * 0.012 + uPulse * 0.036) + ripple;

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
    float fresnel = pow(1.0 - ndotv, 2.8);

    // Slow, laminar magnetic vortex currents
    float t = uTime * (0.35 + uHover * 0.22 + uPulse * 0.45);
    float twist = length(vPosition.xz) * 2.1 - t * 0.85;
    mat2 rot = mat2(cos(twist), -sin(twist), sin(twist), cos(twist));
    vec3 warped = vPosition;
    warped.xz = rot * warped.xz;

    float q = fbm(warped * 2.4 + vec3(0.0, -t * 0.5, t * 0.22));
    float r = fbm(warped * 4.0 + vec3(q * 1.6, t * 0.4, -q * 1.2));
    float plasma = clamp(0.5 + 0.5 * r, 0.0, 1.0);

    // Deep obsidian-violet base with fine restrained cyan magnetic filaments
    vec3 abyss = vec3(0.025, 0.035, 0.11);
    float filament = smoothstep(0.62, 0.90, plasma + vDisplacement * 3.0);
    float coreDensity = pow(ndotv, 2.2);

    vec3 col = mix(abyss, uColorDeep, smoothstep(0.15, 0.55, plasma));
    col = mix(col, uColorViolet, smoothstep(0.45, 0.78, plasma) * 0.82);
    col = mix(col, uColorCyan, filament * 0.88);

    // Controlled luminous inner center & delicate edge containment glow
    vec3 innerPinpoint = vec3(0.75, 0.94, 1.0);
    col += innerPinpoint * pow(coreDensity, 3.4) * (0.52 + uHover * 0.35 + uPulse * 0.72);
    col += innerPinpoint * pow(filament, 2.8) * (0.38 + uHover * 0.28 + uPulse * 0.65);
    col += mix(uColorViolet, uColorCyan, 0.55) * fresnel * (0.65 + uHover * 0.42 + uPulse * 0.75);

    // Smooth edge transparency so plasma feels suspended in volume rather than a hard solid ball
    float alpha = clamp(0.62 + coreDensity * 0.34 + filament * 0.22, 0.0, 0.94);
    float gain = 0.92 + uHover * 0.32 + uPulse * 0.75;
    gl_FragColor = vec4(col * gain, alpha);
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

    // Restrained soft volumetric scatter strictly inside the crystal dome
    float scatter = pow(ndotv, 2.4) * 0.28;
    float rim = pow(1.0 - ndotv, 3.0) * smoothstep(0.05, 0.55, ndotv) * 0.45;
    float breath = 0.5 + 0.5 * sin(vLocalPos.y * 4.5 - uTime * 1.8);

    vec3 col = mix(uColorViolet, uColorCyan, 0.42 + 0.28 * breath + uPulse * 0.2);
    float alpha = (scatter + rim) * (0.36 + uHover * 0.24 + uPulse * 0.42);

    gl_FragColor = vec4(col * (0.95 + uHover * 0.35 + uPulse * 0.65), clamp(alpha, 0.0, 0.55));
  }
`;

export const PULSE_WAVE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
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

  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    // Crisp, refined harmonic ring wave (no oversized glowing bubble)
    float fade = (1.0 - smoothstep(0.18, 0.92, uProgress)) * smoothstep(0.0, 0.06, uProgress);
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.4);
    vec3 col = mix(uColorCyan, uColorViolet, uProgress * 0.65);
    float alpha = fade * (0.35 + rim * 0.55);
    gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 0.72));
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
    float speedBoost = 1.0 + uHover * 0.18 + uPulse * 0.55;
    float angle = aAngle + uTime * aSpeed * speedBoost;

    float r = aRadius + sin(uTime * 1.1 + aPhase) * 0.04 + uPulse * 0.18 * sin(aPhase * 2.0 + 1.0);
    float verticalWave = sin(angle * 2.0 + aPhase + uTime * 0.65) * 0.09;

    vec3 orbitPos = vec3(cos(angle) * r, verticalWave, sin(angle) * r);
    orbitPos = rotateZ(aTiltZ) * rotateX(aTiltX) * orbitPos;

    orbitPos.x += uPointer.x * 0.06 * sin(aPhase);
    orbitPos.y += uPointer.y * 0.06 * cos(aPhase);

    vec4 mvPosition = modelViewMatrix * vec4(orbitPos, 1.0);
    float dist = max(-mvPosition.z, 1.0);

    float radialFade = 1.0 - smoothstep(2.15, 2.65, length(orbitPos));
    float twinkle = 0.58 + 0.42 * sin(uTime * 2.2 + aPhase * 4.0);
    vColorMix = aColorMix;
    vAlpha = radialFade * twinkle * (0.58 + uHover * 0.18 + uPulse * 0.28);

    gl_PointSize = aSize * uPixelRatio * (1.0 + uPulse * 0.25) * (54.0 / dist);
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

    // Fine pinpoint energy spark (sharp center, restrained halo)
    float core = smoothstep(0.16, 0.0, d);
    float halo = exp(-d * 9.5);
    float shape = core * 0.9 + halo * 0.42;

    vec3 col = mix(uColorCyan, uColorViolet, vColorMix);
    col = mix(col, vec3(0.92, 0.98, 1.0), core * 0.5);

    float boost = mix(1.15, 0.92, uIsLight) + uPulse * 0.45;
    gl_FragColor = vec4(col * boost, clamp(shape * vAlpha, 0.0, 0.9));
  }
`;
