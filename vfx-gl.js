import { ART, DEV, RUNE_CIRCLE, SEAL, RIBBON, BEAM, ORBIT, frameRect } from "./layout.js";

const BURST_SLOTS = 6;
const BURST_DURATION = 1.6;
const MAX_BURST_DT = 0.1;
// 2,360 particles total: embers, braziers, helix, scarabs, ash, constellation, burst rings, burst sparks, ribbon motes.
const GL_COUNTS = [320, 420, 520, 220, 240, 260, 120, 140, 120];
const C2D_COUNTS = [150, 200, 240, 100, 110, 120, 60, 70, 60];
const TAU = Math.PI * 2;
const IGNORE_BURST_SEL = ".hud, button, a, input, [data-no-burst]";
const BRAZIERS = [ART.brazierLeft, ART.brazierRight, ART.brazierLeftInner, ART.brazierRightInner];
const DEV_CENTER = Object.freeze({ x: DEV.cx, y: DEV.feetY - DEV.heightY * 0.5 });
const HELIX_END = Object.freeze({ x: DEV.cx, y: DEV.feetY - DEV.heightY * 0.26 });

const PALETTE = Object.freeze({
  crimson: "#ff2e3d",
  deepCrimson: "#d91424",
  oxblood: "#6a0610",
  gold: "#e6b34b",
  goldPale: "#f3d9a4",
  bronze: "#a87624",
  obsidian: "#080507",
});

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const fract = (x) => x - Math.floor(x);
const hash1 = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
const smoothstep = (e0, e1, x) => {
  const v = clamp((x - e0) / (e1 - e0), 0, 1);
  return v * v * (3 - 2 * v);
};

function computeGains(t, reduced, fr, out) {
  const ct = clamp(t, 0, 24);
  const act2Up = smoothstep(4.8, 6.2, ct);
  const act5In = smoothstep(20.6, 22.0, ct);
  const reducedAct5 = reduced && ct >= 21.0;

  // Story gates are pure functions of t; reduced motion freezes transient motion and holds Act V full intensity.
  out.ember = reducedAct5 ? 0.88 : (0.16 + 0.52 * act2Up + 0.20 * act5In);
  out.brazierGlow = reducedAct5 ? 0.58 : (0.08 + 0.92 * act2Up - 0.42 * act5In);
  out.brazierSparks = reducedAct5 ? 0.62 : (0.14 + 0.86 * act2Up - 0.38 * act5In);
  out.eye = reducedAct5 ? 0.55 : smoothstep(4.8, 6.6, ct) * (1.0 - 0.45 * smoothstep(20.8, 22.4, ct));
  out.caustic = reducedAct5 ? 0.72 : (0.06 + 0.94 * smoothstep(4.8, 6.4, ct) - 0.28 * smoothstep(20.8, 22.2, ct));

  out.ribbonGain = reducedAct5 ? 0.0 : smoothstep(8.8, 9.6, ct) * (1.0 - smoothstep(19.6, 21.0, ct));
  out.ribbonProg = reduced ? (ct >= 8.8 && ct < 21.0 ? 1.0 : 0.0) : smoothstep(8.8, 10.6, ct);
  out.seal = reducedAct5 ? 0.70 : smoothstep(9.6, 11.0, ct) * (1.0 - 0.30 * act5In);
  out.beam = reducedAct5 ? 0.24 : smoothstep(9.5, 12.0, ct) * (1.0 - 0.22 * smoothstep(15.5, 17.5, ct)) * (1.0 - 0.69 * act5In);
  out.scarab = reducedAct5 ? 0.0 : smoothstep(9.6, 11.2, ct) * (1.0 - smoothstep(17.2, 19.6, ct));

  out.helix = reduced ? 0.0 : smoothstep(15.5, 17.5, ct) * (1.0 - smoothstep(19.2, 21.0, ct));
  out.ash = reduced ? 0.0 : smoothstep(15.5, 17.2, ct) * (1.0 - smoothstep(19.2, 21.0, ct));
  out.morphFlare = reduced ? 0.0 : smoothstep(17.0, 17.8, ct) * (1.0 - smoothstep(17.8, 19.0, ct));

  out.halo = reducedAct5 ? 1.0 : smoothstep(20.6, 22.0, ct);
  out.lattice = reducedAct5 ? 1.0 : smoothstep(20.8, 22.2, ct);
  out.constellation = reducedAct5 ? 1.0 : smoothstep(20.8, 22.2, ct);
  out.vigStrength = 0.64 - 0.24 * smoothstep(4.4, 6.2, ct);

  if (!reduced && ct > 17.6 && ct < 19.2) {
    const p = (ct - 17.6) / 1.6;
    const ease = 1.0 - (1.0 - p) ** 3;
    // Grow from 0 to ~1.15x floor width in diameter (0.575 * fr.w semi-axis), preserving RUNE_CIRCLE perspective.
    const rx = ease * fr.w * 0.575;
    const aspect = (RUNE_CIRCLE.ry * fr.h) / Math.max(RUNE_CIRCLE.rx * fr.w, 1);
    out.shockRx = rx;
    out.shockRy = rx * aspect;
    out.shockAlpha = smoothstep(0.0, 0.28, p) * (1.0 - smoothstep(0.32, 1.0, p)) * 0.55;
  } else {
    out.shockRx = 0;
    out.shockRy = 0;
    out.shockAlpha = 0;
  }
}

const v2 = (p) => `vec2(${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
const GLSL_PALETTE = `
const vec3 CRIMSON = vec3(1.0, 0.180, 0.239), DEEP_CRIMSON = vec3(0.851, 0.078, 0.141);
const vec3 OXBLOOD = vec3(0.416, 0.024, 0.063), GOLD = vec3(0.902, 0.702, 0.294);
const vec3 GOLD_PALE = vec3(0.953, 0.851, 0.643), BRONZE = vec3(0.659, 0.463, 0.141);
const vec3 OBSIDIAN = vec3(0.031, 0.020, 0.027);`;

const PARTICLE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in float aSeed;
layout(location = 1) in float aPhase;
layout(location = 2) in float aKind;
layout(location = 3) in float aBurst;
uniform vec2 uStage;
uniform vec4 uFrame;
uniform float uDpr, uTime, uClock, uDensity, uSpeed, uBurstScale;
uniform float uEmberGain, uBrazierSparks, uHelixGain, uScarabGain, uAshGain, uConstellationGain, uRibbonGain, uRibbonProg;
uniform vec2 uBurstPos[${BURST_SLOTS}];
uniform float uBurstTime[${BURST_SLOTS}];
out vec3 vColor;
out float vAlpha, vShape;
${GLSL_PALETTE}
float h1(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
vec2 artToCss(vec2 pct) { return uFrame.xy + (pct * 0.01) * uFrame.zw; }
void main() {
  if (aPhase > uDensity) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 0.0, 1.0); vAlpha = 0.0; return; }
  int kind = int(aKind + 0.5);
  float r1 = h1(aSeed * 91.7 + aKind * 17.3);
  float r2 = h1(aPhase * 73.1 + aSeed * 41.9);
  float r3 = h1(aSeed * 53.3 + aPhase * 29.7);
  float sc = max(uFrame.w / 1080.0, 1e-4), clk = uClock * uSpeed, size = 0.0, alpha = 0.0, shape = 0.0;
  vec2 pos = vec2(-999.0);
  vec3 col = CRIMSON;

  if (kind == 0) {
    float life = fract(aPhase + clk * (0.042 + 0.048 * r1));
    pos = vec2(aSeed * uStage.x + sin(clk * (0.35 + 0.45 * r2) + aSeed * 6.28318) * (20.0 + 28.0 * r3) * sc, mix(uStage.y + 18.0, -18.0, life));
    alpha = smoothstep(0.0, 0.14, life) * (1.0 - smoothstep(0.72, 1.0, life)) * (0.76 + 0.24 * sin(clk * (0.45 + 0.55 * r2) * 6.28318 + aSeed * 19.0)) * 0.72 * uEmberGain;
    size = (4.2 + 6.4 * r2) * sc;
    col = mix(CRIMSON, r3 > 0.62 ? GOLD_PALE : GOLD, 0.25 + 0.55 * r1);
  } else if (kind == 1 && uBrazierSparks > 0.001) {
    int idx = min(3, int(aSeed * 4.0));
    vec2 bp = idx == 0 ? ${v2(ART.brazierLeft)} : idx == 1 ? ${v2(ART.brazierRight)} : idx == 2 ? ${v2(ART.brazierLeftInner)} : ${v2(ART.brazierRightInner)};
    float innerScale = idx >= 2 ? 0.76 : 1.0;
    float life = fract(aPhase + clk * (0.24 + 0.26 * r1));
    pos = artToCss(bp) + vec2((r2 - 0.5) * 46.0 * innerScale * sc * (1.0 - 0.28 * life) + sin(life * 5.2 + r3 * 6.28318) * life * 28.0 * innerScale * sc, -life * (135.0 + 185.0 * r3) * innerScale * sc);
    alpha = smoothstep(0.0, 0.08, life) * pow(max(1.0 - life, 0.0001), 1.15) * 0.92 * uBrazierSparks;
    size = mix(10.5, 3.8, life) * (0.7 + 0.6 * r2) * innerScale * sc;
    col = mix(mix(GOLD_PALE, GOLD, smoothstep(0.0, 0.35, life)), CRIMSON, smoothstep(0.32, 0.92, life));
    shape = 1.0;
  } else if (kind == 2 && uHelixGain > 0.001) {
    vec2 p0 = artToCss(${v2(BEAM.from)}), p1 = artToCss(${v2(HELIX_END)}), axis = p1 - p0, perp = normalize(vec2(-axis.y, axis.x));
    float strand = aSeed < 0.5 ? 0.0 : 1.0;
    float s = fract(aPhase + clk * (0.30 + 0.16 * r1));
    float theta = s * 17.2788 - clk * 3.4 + strand * 3.14159;
    float depth = cos(theta);
    // Sweep wide outside the developer silhouette and attenuate inside the body so the Chad reads cleanly.
    float envelope = sin(s * 3.14159) * (0.32 + 1.55 * smoothstep(0.28, 0.85, s));
    float rad = (64.0 + 42.0 * r2) * sc * envelope;
    pos = mix(p0, p1, s) + perp * (sin(theta) * rad + (r3 - 0.5) * 12.0 * sc);
    vec2 fnP = (pos - uFrame.xy) / uFrame.zw;
    float devD = length((fnP - vec2(${(DEV_CENTER.x * 0.01).toFixed(4)}, ${(DEV_CENTER.y * 0.01).toFixed(4)})) / vec2(0.09, 0.21));
    float silAtten = mix(0.35, 1.0, smoothstep(0.65, 1.15, devD));
    alpha = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.86, 1.0, s)) * (0.64 + 0.36 * depth) * silAtten * uHelixGain;
    size = (6.8 + 6.4 * r2 + 3.2 * max(depth, 0.0)) * sc;
    col = strand < 0.5 ? mix(CRIMSON, GOLD_PALE, 0.18 + 0.32 * max(depth, 0.0)) : mix(GOLD, GOLD_PALE, 0.35 + 0.55 * max(depth, 0.0));
    shape = strand < 0.5 ? 0.0 : 1.0;
  } else if (kind == 3 && uScarabGain > 0.001) {
    bool isL = aSeed < 0.5;
    vec2 p0 = artToCss(isL ? ${v2(ART.scarabLeft)} : ${v2(ART.scarabRight)});
    vec2 pc = artToCss(isL ? vec2(33.0, 18.0) : vec2(65.0, 14.0));
    vec2 p2 = artToCss(${v2(BEAM.to)});
    float s = fract(aPhase + clk * (0.20 + 0.16 * r1)), inv = 1.0 - s;
    vec2 tanv = normalize(2.0 * inv * (pc - p0) + 2.0 * s * (p2 - pc));
    pos = inv * inv * p0 + 2.0 * inv * s * pc + s * s * p2 + vec2(-tanv.y, tanv.x) * (sin(s * 9.0 + aSeed * 18.0) * 10.0 + (r2 - 0.5) * 20.0) * sin(s * 3.14159) * sc;
    alpha = smoothstep(0.0, 0.10, s) * (1.0 - smoothstep(0.82, 1.0, s)) * 0.85 * uScarabGain;
    size = (5.0 + 5.6 * r3) * sc;
    col = mix(GOLD, GOLD_PALE, 0.35 + 0.55 * r2);
    shape = 1.0;
  } else if (kind == 4 && uAshGain > 0.001) {
    vec2 origin = artToCss(vec2(${DEV.cx.toFixed(2)} + (r1 + r2 - 1.0) * 11.0, mix(${(DEV.feetY - DEV.heightY).toFixed(2)}, ${DEV.feetY.toFixed(2)}, aSeed)));
    float life = fract(aPhase + (uTime * 0.44 + uClock * 0.26) * uSpeed * (0.40 + 0.34 * r3));
    pos = origin + vec2((sin(life * 5.2 + aSeed * 25.0) * (20.0 + 24.0 * r1) + (r2 - 0.5) * 48.0) * life * sc, -life * (135.0 + 175.0 * r3) * sc);
    alpha = smoothstep(0.0, 0.10, life) * pow(max(1.0 - life, 0.0001), 1.15) * 0.92 * uAshGain;
    size = mix(9.2, 3.6, life) * (0.7 + 0.55 * r1) * sc;
    col = mix(mix(GOLD_PALE, CRIMSON, smoothstep(0.0, 0.38, life)), DEEP_CRIMSON, smoothstep(0.45, 1.0, life));
    shape = 1.0;
  } else if (kind == 5 && uConstellationGain > 0.001) {
    vec2 center = artToCss(${v2(DEV_CENTER)});
    float ang = aSeed * 6.28318 + clk * (0.24 + 0.22 * r2) * (r3 > 0.5 ? 1.0 : -1.0);
    float lift = fract(aPhase + clk * 0.048);
    pos = center + vec2(cos(ang) * (88.0 + 195.0 * r1) * sc, sin(ang) * (32.0 + 68.0 * r1) * sc + (0.5 - lift) * 290.0 * sc);
    alpha = smoothstep(0.0, 0.16, lift) * (1.0 - smoothstep(0.78, 1.0, lift)) * (0.76 + 0.24 * sin(clk * (0.32 + 0.44 * r2) * 6.28318 + aSeed * 31.0)) * 0.85 * uConstellationGain;
    size = (6.0 + 6.8 * r2) * sc;
    col = r3 > 0.38 ? mix(GOLD, GOLD_PALE, r1) : mix(CRIMSON, GOLD_PALE, 0.35 * r1);
    shape = 2.0;
  } else if (kind == 6 || kind == 7) {
    int slot = clamp(int(aBurst + 0.5), 0, ${BURST_SLOTS - 1});
    float age = uBurstTime[slot];
    if (age >= 0.0 && age < ${BURST_DURATION.toFixed(1)}) {
      float p = age / ${BURST_DURATION.toFixed(1)}, q = max(1.0 - p, 0.0001);
      vec2 origin = uBurstPos[slot];
      if (kind == 6) {
        float ang = aSeed * 6.28318 + r1 * 0.22 + p * 0.35 * uSpeed;
        float rad = (14.0 + (122.0 + 48.0 * r2) * (1.0 - q * q * q) * uBurstScale) * sc;
        pos = origin + vec2(cos(ang), sin(ang)) * rad;
        alpha = smoothstep(0.0, 0.08, p) * pow(q, 1.35) * 0.92;
        size = (10.0 + 6.5 * r3) * (1.0 - 0.28 * p) * sc;
        col = mix(DEEP_CRIMSON, CRIMSON, 0.45 + 0.55 * r1);
        shape = r2 > 0.5 ? 3.0 : 4.0;
      } else {
        float ang = aSeed * 6.28318 + r2 * 0.6;
        float dist = (72.0 + 165.0 * r1) * uBurstScale * sc * (1.0 - exp(-p * 3.2)) * 0.72;
        pos = origin + vec2(cos(ang) * dist, sin(ang) * dist - 28.0 * p * p * sc);
        alpha = smoothstep(0.0, 0.06, p) * pow(q, 1.55) * 0.95;
        size = (5.4 + 5.6 * r3) * (1.0 - 0.36 * p) * sc;
        col = mix(GOLD, GOLD_PALE, 0.35 + 0.65 * r1);
        shape = 1.0;
      }
    }
  } else if (kind == 8 && uRibbonGain > 0.001 && uRibbonProg > 0.01) {
    float s = fract(aPhase + clk * (0.34 + 0.24 * r1)) * uRibbonProg;
    float inv = 1.0 - s;
    vec2 p0 = artToCss(${v2(RIBBON.from)}), pc = artToCss(${v2(RIBBON.ctrl)}), p2 = artToCss(${v2(RIBBON.to)});
    vec2 tanv = normalize(2.0 * inv * (pc - p0) + 2.0 * s * (p2 - pc));
    vec2 perp = vec2(-tanv.y, tanv.x);
    float spread = (sin(s * 14.0 + clk * 3.0 + aSeed * 18.0) * 6.5 + (r2 - 0.5) * 14.0) * sc;
    pos = inv * inv * p0 + 2.0 * inv * s * pc + s * s * p2 + perp * spread;
    float rHi = uRibbonProg + 0.02;
    float rLo = min(max(uRibbonProg - 0.08, 0.02), rHi - 1e-4);
    alpha = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(rLo, rHi, s)) * 0.92 * uRibbonGain;
    size = (5.2 + 5.8 * r3) * sc;
    col = r2 > 0.42 ? mix(CRIMSON, GOLD_PALE, 0.45 * r1) : mix(GOLD, GOLD_PALE, 0.55 * r1);
    shape = 1.0;
  }

  vColor = col; vAlpha = alpha; vShape = shape;
  if (alpha <= 0.002 || size <= 0.01) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  vec2 clip = (pos / uStage) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = clamp(size * uDpr, 1.0, 64.0 * uDpr);
}`;

const PARTICLE_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha, vShape;
out vec4 fragColor;
const vec3 GOLD_PALE = vec3(0.953, 0.851, 0.643);
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p), mask = 0.0, core = 0.0;
  if (r > 1.0) discard;
  if (vShape < 0.5) {
    core = exp(-r * r * 4.2);
    mask = core * 0.90 + (1.0 - r) * (1.0 - r) * 0.45;
  } else if (vShape < 1.5) {
    core = exp(-r * r * 6.8);
    mask = core * 0.96 + (exp(-abs(p.x) * 7.2) + exp(-abs(p.y) * 7.2)) * exp(-r * 2.4) * 0.36;
  } else if (vShape < 2.5) {
    core = exp(-r * r * 6.0);
    mask = max(core, (exp(-abs(p.x) * 8.2) * exp(-abs(p.y) * 2.1) + exp(-abs(p.y) * 8.2) * exp(-abs(p.x) * 2.1)) * 0.72);
  } else if (vShape < 3.5) {
    float d = abs(p.x) + abs(p.y);
    core = exp(-d * d * 8.0) * 0.60;
    mask = (1.0 - smoothstep(0.72, 0.96, d)) * smoothstep(0.32, 0.56, d) * 0.95 + core;
  } else {
    float dr = (r - 0.62) / 0.14;
    core = exp(-r * r * 12.0) * 0.40;
    mask = exp(-(dr * dr)) * 0.95 + core;
  }
  float a = clamp(mask * vAlpha, 0.0, 1.0);
  if (a <= 0.002) discard;
  vec3 col = mix(vColor, GOLD_PALE, core * 0.48);
  // Premultiplied additive output paired with gl.blendFunc(gl.ONE, gl.ONE).
  fragColor = vec4(col * a, a);
}`;

const POST_VERT = `#version 300 es
precision highp float;
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;

const POST_FRAG = `#version 300 es
precision highp float;
uniform vec2 uStage;
uniform vec4 uFrame, uStepsLeft, uStepsRight;
uniform float uDpr, uClock, uReduced;
uniform float uBrazierGlow, uEyeGain, uCausticGain, uRibbonGain, uRibbonProg, uSealGain;
uniform float uBeamGain, uHelixGain, uMorphFlare, uHaloGain, uLatticeGain, uVigStrength;
uniform float uShockRx, uShockRy, uShockAlpha;
out vec4 fragColor;
${GLSL_PALETTE}
vec2 artToCss(vec2 pct) { return uFrame.xy + (pct * 0.01) * uFrame.zw; }
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 3; i++) { sum += amp * vnoise(p); p = p * 2.03 + vec2(17.1, 31.7); amp *= 0.5; }
  return sum;
}
float rectMask(vec2 fn, vec4 r) {
  vec2 lo = smoothstep(r.xy - 0.018, r.xy + 0.024, fn), hi = 1.0 - smoothstep(r.xy + r.zw - 0.024, r.xy + r.zw + 0.018, fn);
  return lo.x * lo.y * hi.x * hi.y;
}
float causticField(vec2 uv, float t) {
  vec2 p = uv * 12.5;
  float net = abs(sin(p.x + sin(p.y * 0.9 - t * 0.95)) + sin(p.y * 1.2 - cos(p.x * 0.8 - t * 0.72)) + sin((p.x + p.y) * 0.78 - t * 0.6)) / 3.0;
  return pow(max(1.0 - net, 0.0001), 2.8);
}
vec2 qbez(vec2 a, vec2 b, vec2 c, float s) {
  float inv = 1.0 - s;
  return inv * inv * a + 2.0 * inv * s * b + s * s * c;
}
void addLight(inout vec3 rgb, vec3 col, float alpha) {
  rgb += col * clamp(alpha, 0.0, 1.0);
}
void main() {
  vec2 css = vec2(gl_FragCoord.x / uDpr, uStage.y - gl_FragCoord.y / uDpr);
  vec2 fn = (css - uFrame.xy) / uFrame.zw;
  float sc = max(uFrame.w / 1080.0, 1e-4), live = 1.0 - uReduced, mt = uClock * live;
  vec3 addRgb = vec3(0.0);

  if (uCausticGain > 0.002) {
    float stepMask = max(rectMask(fn, uStepsLeft), rectMask(fn, uStepsRight));
    if (stepMask > 0.002) {
      vec2 flowUv = vec2(fn.x, fn.y - mt * 0.045);
      float cVal = causticField(flowUv, mt * 0.65);
      float breathe = 0.84 + 0.16 * sin(mt * 1.1);
      vec3 cCol = mix(mix(DEEP_CRIMSON, CRIMSON, smoothstep(0.12, 0.72, cVal)), GOLD_PALE, smoothstep(0.66, 0.96, cVal) * 0.52);
      addLight(addRgb, cCol, stepMask * (0.16 + 0.84 * cVal) * 0.44 * uCausticGain * breathe);
    }
  }

  if (uBrazierGlow > 0.002) {
    vec2 brPos[4] = vec2[4](${v2(ART.brazierLeft)}, ${v2(ART.brazierRight)}, ${v2(ART.brazierLeftInner)}, ${v2(ART.brazierRightInner)});
    for (int i = 0; i < 4; i++) {
      vec2 bCss = artToCss(brPos[i]);
      float rad = (i < 2 ? 96.0 : 72.0) * sc;
      vec2 dv = (css - bCss) / vec2(rad, rad * 1.22);
      float d2 = dot(dv, dv);
      if (d2 < 3.6) {
        float fi = float(i);
        float flick = 0.90 + 0.06 * sin(mt * 2.1 + fi * 1.9) + 0.04 * sin(mt * 3.4 + fi * 3.1);
        float core = exp(-d2 * 3.4);
        float halo = exp(-d2 * 0.88);
        vec3 bCol = mix(mix(DEEP_CRIMSON, CRIMSON, smoothstep(0.0, 0.55, halo)), mix(GOLD, GOLD_PALE, core), smoothstep(0.15, 0.88, core));
        addLight(addRgb, bCol, (core * 0.58 + halo * 0.40) * uBrazierGlow * flick);
      }
    }
  }

  if (uEyeGain > 0.002) {
    vec2 eyes[2] = vec2[2](${v2(ART.eyeLeft)}, ${v2(ART.eyeRight)});
    for (int i = 0; i < 2; i++) {
      vec2 ec = artToCss(eyes[i]);
      vec2 dv = (css - ec) / (26.0 * sc);
      float d2 = dot(dv * vec2(0.88, 1.28), dv * vec2(0.88, 1.28));
      if (d2 < 6.0) {
        float core = exp(-d2 * 4.5);
        float bloom = exp(-d2 * 0.72);
        float streak = exp(-abs(dv.y) * 5.2) * exp(-abs(dv.x) * 0.75) * 0.45;
        vec3 eCol = mix(CRIMSON, GOLD_PALE, core * 0.42);
        addLight(addRgb, eCol, (core * 0.85 + bloom * 0.52 + streak) * uEyeGain);
      }
    }
  }

  if (uRibbonGain > 0.002 && uRibbonProg > 0.005 && fn.x > 0.21 && fn.x < 0.49 && fn.y > -0.06 && fn.y < 0.22) {
    vec2 rp0 = artToCss(${v2(RIBBON.from)}), rpc = artToCss(${v2(RIBBON.ctrl)}), rp2 = artToCss(${v2(RIBBON.to)});
    float minD = 1e6, bestU = 0.0;
    vec2 prev = rp0;
    for (int i = 1; i <= 12; i++) {
      float u1 = (float(i) / 12.0) * uRibbonProg;
      vec2 cur = qbez(rp0, rpc, rp2, u1);
      vec2 seg = cur - prev;
      float segL2 = max(dot(seg, seg), 1e-4);
      float h = clamp(dot(css - prev, seg) / segL2, 0.0, 1.0);
      float d = length(css - (prev + seg * h));
      if (d < minD) {
        minD = d;
        bestU = mix(((float(i - 1) / 12.0) * uRibbonProg), u1, h);
      }
      prev = cur;
    }
    float pulse = 0.78 + 0.22 * sin(bestU * 18.0 - mt * 4.8);
    float dCore = minD / (5.6 * sc), dRim = minD / (16.0 * sc), dAura = minD / (34.0 * sc);
    float core = exp(-(dCore * dCore));
    float rim = exp(-(dRim * dRim));
    float aura = exp(-(dAura * dAura));
    vec3 rCol = mix(mix(DEEP_CRIMSON, CRIMSON, rim), mix(GOLD, GOLD_PALE, core * 0.72), core * 0.75 + 0.16 * pulse * rim);
    addLight(addRgb, rCol, (core * 0.96 + rim * 0.68 + aura * 0.32) * pulse * uRibbonGain);
    if (uRibbonProg < 0.995) {
      float tipD = length(css - qbez(rp0, rpc, rp2, uRibbonProg)) / (20.0 * sc);
      addLight(addRgb, GOLD_PALE, exp(-tipD * tipD * 1.6) * 0.92 * uRibbonGain);
    }
  }

  if (uSealGain > 0.002) {
    float dist = length(css - artToCss(${v2(SEAL)}));
    float rMax = 0.080 * uFrame.w;
    if (dist < rMax) {
      float rCore = max(0.025 * uFrame.w, 6.0);
      float rCorona = max(0.070 * uFrame.w, 16.0);
      float rCapLo = 0.052 * uFrame.w;
      float cap = 1.0 - smoothstep(rCapLo, max(rMax, rCapLo + 1e-4), dist);
      float sCore = dist / rCore, sCor = dist / rCorona;
      float core = exp(-(sCore * sCore) * 1.45);
      float corona = exp(-(sCor * sCor) * 1.65) * cap;
      addLight(addRgb, mix(DEEP_CRIMSON, CRIMSON, 0.68), corona * 0.62 * uSealGain);
      addLight(addRgb, mix(GOLD, GOLD_PALE, 0.78), core * 0.84 * uSealGain);
    }
  }

  if (uBeamGain > 0.002) {
    vec2 p0 = artToCss(${v2(BEAM.from)}), axis = artToCss(${v2(BEAM.to)}) - p0;
    float len = length(axis);
    vec2 dir = axis / len, d = css - p0;
    float along = dot(d, dir), across = dot(d, vec2(-dir.y, dir.x));
    float u = along / len;
    if (u > -0.08 && u < 1.52) {
      // Conical width: ~3% of frame width at the seal widening to ~9% at the developer head.
      float halfW = mix(0.015, 0.045, clamp(u, 0.0, 1.35)) * uFrame.z;
      float nw = across / halfW;
      if (abs(nw) < 2.6) {
        float cone = exp(-(nw * nw) * 1.50);
        float inW = across / (halfW * 0.48), clW = across / (halfW * 0.17);
        float inner = exp(-(inW * inW) * 1.70);
        float centerLine = exp(-(clW * clW) * 1.85);
        float axial = smoothstep(-0.04, 0.04, u) * (1.0 - smoothstep(1.02, 1.46, u));
        float streaks = fbm(vec2(atan(across, max(along, 18.0)) * 9.0, u * 2.0 - mt * 0.30));
        float breathe = 0.94 + 0.06 * sin(mt * 0.55);
        float vol = (0.72 + 0.58 * streaks) * axial * uBeamGain * breathe;
        vec3 shaftCol = mix(mix(DEEP_CRIMSON, CRIMSON, smoothstep(0.0, 0.60, cone)), GOLD, inner * 0.58);
        addLight(addRgb, shaftCol, (cone * 0.44 + inner * 0.34) * vol);
        addLight(addRgb, GOLD_PALE, centerLine * 0.50 * (0.82 + 0.36 * streaks) * axial * uBeamGain * breathe);
      }
    }
  }

  if (uHelixGain > 0.002) {
    vec2 p0 = artToCss(${v2(BEAM.from)}), axis = artToCss(${v2(HELIX_END)}) - p0;
    float len = length(axis);
    vec2 dir = axis / len, d = css - p0;
    float s = dot(d, dir) / len, across = dot(d, vec2(-dir.y, dir.x));
    if (s > 0.0 && s < 1.0) {
      float env = sin(s * 3.14159) * (0.32 + 1.55 * smoothstep(0.28, 0.85, s));
      float rad = 92.0 * sc * env;
      float th = s * 17.2788 - mt * 3.4;
      float x1 = sin(th) * rad, x2 = -x1;
      float d1 = abs(across - x1) / (15.0 * sc), d2 = abs(across - x2) / (15.0 * sc);
      float maskS = smoothstep(0.0, 0.10, s) * (1.0 - smoothstep(0.84, 1.0, s));
      float devD = length((fn - vec2(${(DEV_CENTER.x * 0.01).toFixed(4)}, ${(DEV_CENTER.y * 0.01).toFixed(4)})) / vec2(0.09, 0.21));
      float silAtten = mix(0.35, 1.0, smoothstep(0.65, 1.15, devD));
      float ribbon1 = exp(-d1 * d1) * (0.68 + 0.32 * cos(th));
      float ribbon2 = exp(-d2 * d2) * (0.68 - 0.32 * cos(th));
      addLight(addRgb, mix(CRIMSON, GOLD_PALE, 0.25), ribbon1 * 0.54 * maskS * silAtten * uHelixGain);
      addLight(addRgb, mix(GOLD, GOLD_PALE, 0.45), ribbon2 * 0.56 * maskS * silAtten * uHelixGain);
    }
  }

  if (uMorphFlare > 0.002) {
    vec2 dc = (css - artToCss(${v2(DEV_CENTER)})) / (vec2(235.0, 275.0) * sc);
    float r2 = dot(dc, dc);
    if (r2 < 3.6) {
      float core = exp(-r2 * 2.8);
      float outer = exp(-r2 * 0.72);
      vec3 mCol = mix(CRIMSON, mix(GOLD, GOLD_PALE, core * 0.72), core * 0.76 + outer * 0.22);
      addLight(addRgb, mCol, (core * 0.38 + outer * 0.28) * uMorphFlare);
      float crestD = length((css - artToCss(vec2(50.0, 62.0))) / (44.0 * sc));
      addLight(addRgb, GOLD_PALE, exp(-crestD * crestD * 2.2) * 0.28 * uMorphFlare);
    }
  }

  if (uHaloGain > 0.002) {
    vec2 dc = (css - artToCss(${v2(DEV_CENTER)})) / (vec2(265.0, 310.0) * sc);
    float r2 = dot(dc, dc);
    if (r2 < 4.2) {
      float pulse = uReduced > 0.5 ? 0.92 : (0.82 + 0.18 * sin(uClock * 0.94248));
      float ang = atan(dc.y, dc.x);
      float rays = 0.84 + 0.16 * sin(ang * 12.0 + mt * 0.25) * cos(ang * 5.0 - mt * 0.18);
      float core = exp(-r2 * 2.2);
      float halo = exp(-r2 * 0.62);
      vec3 hCol = mix(mix(CRIMSON, GOLD, smoothstep(0.0, 0.65, halo)), GOLD_PALE, core * 0.65);
      addLight(addRgb, hCol, (core * 0.48 + halo * 0.36 * rays) * uHaloGain * pulse);
    }
  }

  if (uLatticeGain > 0.002) {
    vec2 oc = artToCss(vec2(${ORBIT.cx.toFixed(2)}, ${ORBIT.cy.toFixed(2)}));
    vec2 orad = vec2(${ORBIT.rx.toFixed(2)}, ${ORBIT.ry.toFixed(2)}) * 0.01 * uFrame.zw;
    vec2 e = (css - oc) / orad;
    float k0 = length(e);
    if (k0 > 0.66 && k0 < 1.34 && e.y < 0.38) {
      float k1 = max(length(e / orad), 1e-4);
      float baseDist = k0 * (k0 - 1.0) / k1;
      float innerDist = k0 * (k0 - 0.86) / k1;
      float outerDist = k0 * (k0 - 1.14) / k1;
      float backMask = 1.0 - smoothstep(-0.06, 0.34, e.y);
      // Soft cutout over Chad's head and upper torso so the arc reads behind and beside the shoulders.
      float torsoD = length((fn - vec2(0.50, 0.555)) / vec2(0.048, 0.098));
      float behindMask = smoothstep(0.70, 1.05, torsoD);
      float ang = atan(e.y, e.x);
      float dash = 0.52 + 0.48 * smoothstep(-0.25, 0.35, sin(ang * 22.0 - mt * 2.2));
      float bd1 = baseDist / (2.6 * sc), bd2 = baseDist / (8.5 * sc);
      float id1 = innerDist / (1.8 * sc), od1 = outerDist / (1.8 * sc);
      float mainLine = exp(-(bd1 * bd1)) * (0.45 + 0.55 * dash) + exp(-(bd2 * bd2)) * 0.30;
      float twinLines = (exp(-(id1 * id1)) + exp(-(od1 * od1))) * 0.68;
      float band = smoothstep(0.84, 0.87, k0) * (1.0 - smoothstep(1.13, 1.16, k0));
      float latA = abs(fract((ang / 6.28318) * 18.0 + (k0 - 1.0) * 2.4 - mt * 0.05) - 0.5) * 22.0;
      float latB = abs(fract((ang / 6.28318) * 18.0 - (k0 - 1.0) * 2.4 + mt * 0.04) - 0.5) * 22.0;
      float struts = (exp(-(latA * latA)) + exp(-(latB * latB))) * band * 0.62;
      float nb = baseDist / (4.8 * sc), na = abs(fract((ang / 6.28318) * 12.0 - mt * 0.04) - 0.5) * 14.0;
      float nodes = exp(-(nb * nb)) * exp(-(na * na)) * 0.78;
      float latAlpha = (mainLine + twinLines + struts + nodes) * backMask * behindMask * uLatticeGain * 0.80;
      addLight(addRgb, mix(GOLD, GOLD_PALE, clamp(nodes + mainLine * 0.45, 0.0, 1.0)), latAlpha);
    }
  }

  if (uShockAlpha > 0.002 && uShockRx > 1.0 && uShockRy > 1.0) {
    vec2 scCenter = artToCss(vec2(${RUNE_CIRCLE.cx.toFixed(2)}, ${RUNE_CIRCLE.cy.toFixed(2)}));
    vec2 rad = vec2(uShockRx, uShockRy);
    vec2 e = (css - scCenter) / rad;
    float k0 = length(e);
    if (k0 > 0.45 && k0 < 1.55) {
      float k1 = max(length(e / rad), 1e-4);
      float ellDist = k0 * (k0 - 1.0) / k1;
      float persp = mix(0.82, 1.28, clamp((e.y + 1.0) * 0.5, 0.0, 1.0));
      float dNorm = ellDist / persp;
      float dc = dNorm / (8.5 * sc), db = dNorm / (28.0 * sc);
      float core = exp(-(dc * dc));
      float band = exp(-(db * db));
      float trail = smoothstep(-105.0 * sc, 0.0, dNorm) * (1.0 - smoothstep(0.0, 14.0 * sc, dNorm)) * 0.24;
      vec3 sCol = mix(mix(DEEP_CRIMSON, CRIMSON, band), mix(GOLD, GOLD_PALE, core * 0.72), core * 0.82);
      addLight(addRgb, sCol, (core * 0.96 + band * 0.66 + trail) * uShockAlpha);
    }
  }

  vec2 uv = css / uStage - 0.5;
  float r2 = dot(uv * vec2(1.14, 1.04), uv * vec2(1.14, 1.04));
  float vigA = smoothstep(0.16, 0.80, r2) * uVigStrength;
  vec3 glow = min(addRgb, 0.85 + (addRgb - 0.85) / (1.0 + 2.4 * max(addRgb - 0.85, 0.0)));
  vec3 finalRgb = clamp(OBSIDIAN * vigA + glow, 0.0, 1.0);
  float maxRgb = max(finalRgb.r, max(finalRgb.g, finalRgb.b));
  float finalA = clamp(max(vigA, maxRgb), 0.0, 1.0);
  fragColor = vec4(finalRgb, finalA);
}`;

function buildParticleBuffer(counts) {
  const total = counts.reduce((a, b) => a + b, 0);
  const data = new Float32Array(total * 4);
  let ptr = 0;
  for (let kind = 0; kind < counts.length; kind++) {
    const count = counts[kind];
    for (let k = 0; k < count; k++) {
      data[ptr++] = (k + 0.5) / count;
      data[ptr++] = fract(k * 0.6180339887498949 + kind * 0.1731);
      data[ptr++] = kind;
      data[ptr++] = (kind === 6 || kind === 7) ? k % BURST_SLOTS : 0;
    }
  }
  return { data, count: total };
}

function compileShader(gl, type, source) {
  const s = gl.createShader(type);
  if (!s) throw new Error("Shader allocation failed");
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Shader compile error: ${log}`);
  }
  return s;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const p = gl.createProgram();
  if (!p) throw new Error("Program allocation failed");
  gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error(`Program link error: ${log}`);
  }
  return p;
}

function initGLResources(gl, particleBuf) {
  let ptProg = null, postProg = null;
  try {
    ptProg = linkProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
    postProg = linkProgram(gl, POST_VERT, POST_FRAG);
  } catch (err) {
    if (ptProg) gl.deleteProgram(ptProg);
    if (postProg) gl.deleteProgram(postProg);
    throw err;
  }
  const vbo = gl.createBuffer(), ptVao = gl.createVertexArray(), postVao = gl.createVertexArray();
  gl.bindVertexArray(ptVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, particleBuf.data, gl.STATIC_DRAW);
  for (let loc = 0; loc < 4; loc++) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 1, gl.FLOAT, false, 16, loc * 4);
  }
  gl.bindVertexArray(null);
  const locs = (prog, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const uPt = locs(ptProg, [
    "uStage", "uFrame", "uDpr", "uTime", "uClock", "uDensity", "uSpeed", "uBurstScale",
    "uEmberGain", "uBrazierSparks", "uHelixGain", "uScarabGain", "uAshGain", "uConstellationGain",
    "uRibbonGain", "uRibbonProg", "uBurstPos", "uBurstTime",
  ]);
  const uPost = locs(postProg, [
    "uStage", "uFrame", "uDpr", "uClock", "uReduced", "uStepsLeft", "uStepsRight",
    "uBrazierGlow", "uEyeGain", "uCausticGain", "uRibbonGain", "uRibbonProg", "uSealGain",
    "uBeamGain", "uHelixGain", "uMorphFlare", "uHaloGain", "uLatticeGain", "uVigStrength",
    "uShockRx", "uShockRy", "uShockAlpha",
  ]);
  return { ptProg, postProg, vbo, ptVao, postVao, uPt, uPost };
}

function releaseGLResources(gl, res) {
  if (!gl || !res) return;
  gl.deleteBuffer(res.vbo);
  gl.deleteVertexArray(res.ptVao);
  gl.deleteVertexArray(res.postVao);
  gl.deleteProgram(res.ptProg);
  gl.deleteProgram(res.postProg);
}

function makeSprite(stops, rune = false) {
  const size = 32, c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const h = size * 0.5;
  if (rune) {
    ctx.strokeStyle = PALETTE.crimson; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(h, 4); ctx.lineTo(size - 4, h); ctx.lineTo(h, size - 4); ctx.lineTo(4, h); ctx.closePath();
    ctx.stroke(); ctx.fillStyle = "rgba(255, 46, 61, 0.42)"; ctx.fill();
  } else {
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function create2DFallback(canvas) {
  const ctx = canvas.getContext("2d");
  const buf = buildParticleBuffer(C2D_COUNTS);
  const sprites = {
    crimson: makeSprite([0, PALETTE.goldPale, 0.28, PALETTE.crimson, 0.62, PALETTE.deepCrimson, 1, "rgba(106,6,16,0)"]),
    gold: makeSprite([0, PALETTE.goldPale, 0.36, PALETTE.gold, 0.72, PALETTE.bronze, 1, "rgba(168,118,36,0)"]),
    ash: makeSprite([0, PALETTE.crimson, 0.48, PALETTE.oxblood, 1, "rgba(8,5,7,0)"]),
    rune: makeSprite(null, true),
  };
  const bxArr = new Float32Array(4), byArr = new Float32Array(4);

  return function render2D(state, dims, gains, burstPos, burstTime) {
    if (!ctx) return;
    const { logicalW, logicalH, dpr, fr } = dims;
    const sc = fr.h / 1080, live = state.reduced ? 0 : 1;
    const speed = state.reduced ? 0.0 : 1.0, density = state.reduced ? 0.85 : 1.0;
    const burstScale = state.reduced ? 0.55 : 1.0, clk = state.clock * speed;
    const toX = (p) => fr.x + p * 0.01 * fr.w, toY = (p) => fr.y + p * 0.01 * fr.h;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);

    // Over-composited chiaroscuro vignette.
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const vigR = dims.diag * 0.58;
    const vig = ctx.createRadialGradient(logicalW * 0.5, logicalH * 0.5, vigR * 0.22, logicalW * 0.5, logicalH * 0.5, vigR);
    vig.addColorStop(0, "rgba(8, 5, 7, 0)");
    vig.addColorStop(0.55, `rgba(8, 5, 7, ${(gains.vigStrength * 0.25).toFixed(3)})`);
    vig.addColorStop(1, `rgba(8, 5, 7, ${gains.vigStrength.toFixed(3)})`);
    ctx.fillStyle = vig; ctx.fillRect(0, 0, logicalW, logicalH);

    // Additive light layer matching WebGL2 story gates.
    ctx.globalCompositeOperation = "lighter";

    if (gains.caustic > 0.002) {
      const cBreathe = state.reduced ? 0.88 : 0.84 + 0.16 * Math.sin(state.clock * 1.1);
      ctx.globalAlpha = 0.38 * gains.caustic * cBreathe;
      for (const r of [ART.stepsLeft, ART.stepsRight]) {
        const rx = toX(r.x), ry = toY(r.y), rw = r.w * 0.01 * fr.w, rh = r.h * 0.01 * fr.h;
        ctx.drawImage(sprites.crimson, rx, ry, rw, rh);
        ctx.globalAlpha = 0.22 * gains.caustic * cBreathe;
        const sh = Math.sin(state.clock * 1.3 * live) * 14 * sc;
        ctx.drawImage(sprites.gold, rx + rw * 0.15 + sh, ry + rh * 0.15, rw * 0.7, rh * 0.6);
        ctx.globalAlpha = 0.38 * gains.caustic * cBreathe;
      }
    }

    for (let j = 0; j < 4; j++) { bxArr[j] = toX(BRAZIERS[j].x); byArr[j] = toY(BRAZIERS[j].y); }
    if (gains.brazierGlow > 0.002) {
      for (let j = 0; j < 4; j++) {
        const rad = (j < 2 ? 128 : 96) * sc;
        const flick = state.reduced ? 0.92 : 0.90 + 0.06 * Math.sin(state.clock * 2.1 + j * 1.9);
        ctx.globalAlpha = 0.68 * gains.brazierGlow * flick;
        ctx.drawImage(sprites.crimson, bxArr[j] - rad, byArr[j] - rad * 1.15, rad * 2, rad * 2.3);
        ctx.globalAlpha = 0.56 * gains.brazierGlow * flick;
        ctx.drawImage(sprites.gold, bxArr[j] - rad * 0.55, byArr[j] - rad * 0.65, rad * 1.1, rad * 1.3);
      }
    }

    if (gains.eye > 0.002) {
      for (const eye of [ART.eyeLeft, ART.eyeRight]) {
        const ex = toX(eye.x), ey = toY(eye.y), r = 28 * sc;
        ctx.globalAlpha = 0.78 * gains.eye;
        ctx.drawImage(sprites.crimson, ex - r, ey - r * 0.56, r * 2, r * 1.12);
        ctx.globalAlpha = 0.54 * gains.eye;
        ctx.drawImage(sprites.gold, ex - r * 0.36, ey - r * 0.22, r * 0.72, r * 0.44);
      }
    }

    const rp0x = toX(RIBBON.from.x), rp0y = toY(RIBBON.from.y);
    const rpcx = toX(RIBBON.ctrl.x), rpcy = toY(RIBBON.ctrl.y);
    const rp2x = toX(RIBBON.to.x), rp2y = toY(RIBBON.to.y);
    if (gains.ribbonGain > 0.002 && gains.ribbonProg > 0.005) {
      const steps = 16;
      ctx.lineCap = "round";
      const drawCurve = (color, width, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let k = 0; k <= steps; k++) {
          const s = (k / steps) * gains.ribbonProg, inv = 1 - s;
          const x = inv * inv * rp0x + 2 * inv * s * rpcx + s * s * rp2x;
          const y = inv * inv * rp0y + 2 * inv * s * rpcy + s * s * rp2y;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawCurve(PALETTE.deepCrimson, 26 * sc, 0.34 * gains.ribbonGain);
      drawCurve(PALETTE.crimson, 13 * sc, 0.62 * gains.ribbonGain);
      drawCurve(PALETTE.goldPale, 4.5 * sc, 0.82 * gains.ribbonGain);
    }

    const sealX = toX(SEAL.x), sealY = toY(SEAL.y);
    if (gains.seal > 0.002) {
      const rCore = 0.025 * fr.h, rCorona = 0.072 * fr.h;
      ctx.globalAlpha = 0.62 * gains.seal;
      ctx.drawImage(sprites.crimson, sealX - rCorona, sealY - rCorona, rCorona * 2, rCorona * 2);
      ctx.globalAlpha = 0.84 * gains.seal;
      ctx.drawImage(sprites.gold, sealX - rCore * 1.4, sealY - rCore * 1.4, rCore * 2.8, rCore * 2.8);
    }

    const b0x = toX(BEAM.from.x), b0y = toY(BEAM.from.y), b1x = toX(BEAM.to.x), b1y = toY(BEAM.to.y);
    const bAx = b1x - b0x, bAy = b1y - b0y, bLen = Math.hypot(bAx, bAy) || 1;
    const bPx = -bAy / bLen, bPy = bAx / bLen;
    if (gains.beam > 0.002) {
      const ex = b0x + bAx * 1.42, ey = b0y + bAy * 1.42;
      const w0 = 0.015 * fr.w, w1 = 0.045 * fr.w * 1.25;
      const br = state.reduced ? 0.94 : 0.94 + 0.06 * Math.sin(state.clock * 0.55);
      const drawCone = (scaleW, c0, c1) => {
        const bg = ctx.createLinearGradient(b0x, b0y, ex, ey);
        bg.addColorStop(0, c0);
        bg.addColorStop(0.68, c1);
        bg.addColorStop(1, "rgba(106, 6, 16, 0)");
        ctx.globalAlpha = 1; ctx.fillStyle = bg; ctx.beginPath();
        ctx.moveTo(b0x - bPx * w0 * scaleW, b0y - bPy * w0 * scaleW);
        ctx.lineTo(b0x + bPx * w0 * scaleW, b0y + bPy * w0 * scaleW);
        ctx.lineTo(ex + bPx * w1 * scaleW, ey + bPy * w1 * scaleW);
        ctx.lineTo(ex - bPx * w1 * scaleW, ey - bPy * w1 * scaleW);
        ctx.closePath(); ctx.fill();
      };
      drawCone(1.15, `rgba(255, 46, 61, ${(0.44 * gains.beam * br).toFixed(3)})`, `rgba(217, 20, 36, ${(0.34 * gains.beam * br).toFixed(3)})`);
      drawCone(0.50, `rgba(230, 179, 75, ${(0.42 * gains.beam * br).toFixed(3)})`, `rgba(230, 179, 75, ${(0.28 * gains.beam * br).toFixed(3)})`);
      drawCone(0.18, `rgba(243, 217, 164, ${(0.52 * gains.beam * br).toFixed(3)})`, `rgba(243, 217, 164, ${(0.32 * gains.beam * br).toFixed(3)})`);
    }

    const devX = toX(DEV_CENTER.x), devY = toY(DEV_CENTER.y);
    const devRx = 0.09 * fr.w, devRy = 0.21 * fr.h;
    const silAtten2D = (px, py) => {
      const d = Math.hypot((px - devX) / devRx, (py - devY) / devRy);
      return 0.35 + 0.65 * smoothstep(0.65, 1.15, d);
    };

    const h1x = toX(HELIX_END.x), h1y = toY(HELIX_END.y);
    const hAx = h1x - b0x, hAy = h1y - b0y, hLen = Math.hypot(hAx, hAy) || 1;
    const hPx = -hAy / hLen, hPy = hAx / hLen;
    if (gains.helix > 0.002) {
      for (let strand = 0; strand < 2; strand++) {
        const strokeHelix = (color, width, baseAlpha) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          let prevX = b0x, prevY = b0y;
          for (let k = 1; k <= 36; k++) {
            const s = k / 36;
            const th = s * 17.2788 - clk * 3.4 + strand * Math.PI;
            const env = Math.sin(s * Math.PI) * (0.32 + 1.55 * smoothstep(0.28, 0.85, s));
            const offP = Math.sin(th) * 92 * sc * env;
            const px = b0x + hAx * s + hPx * offP, py = b0y + hAy * s + hPy * offP;
            const atten = silAtten2D((prevX + px) * 0.5, (prevY + py) * 0.5);
            ctx.globalAlpha = baseAlpha * gains.helix * atten;
            ctx.beginPath(); ctx.moveTo(prevX, prevY); ctx.lineTo(px, py); ctx.stroke();
            prevX = px; prevY = py;
          }
        };
        strokeHelix(strand === 0 ? PALETTE.deepCrimson : PALETTE.gold, 20 * sc, 0.22);
        strokeHelix(strand === 0 ? PALETTE.crimson : PALETTE.goldPale, 7 * sc, 0.52);
      }
    }

    if (gains.morphFlare > 0.002) {
      const rM = 250 * sc;
      ctx.globalAlpha = 0.36 * gains.morphFlare;
      ctx.drawImage(sprites.crimson, devX - rM, devY - rM * 1.1, rM * 2, rM * 2.2);
      ctx.globalAlpha = 0.34 * gains.morphFlare;
      ctx.drawImage(sprites.gold, devX - rM * 0.52, devY - rM * 0.58, rM * 1.04, rM * 1.16);
      const rC = 52 * sc;
      ctx.globalAlpha = 0.28 * gains.morphFlare;
      ctx.drawImage(sprites.gold, toX(50) - rC, toY(62) - rC, rC * 2, rC * 2);
    }

    if (gains.halo > 0.002) {
      const pulse = state.reduced ? 0.92 : 0.82 + 0.18 * Math.sin(state.clock * 0.94248);
      const rH = 310 * sc;
      ctx.globalAlpha = 0.44 * gains.halo * pulse;
      ctx.drawImage(sprites.crimson, devX - rH, devY - rH * 1.12, rH * 2, rH * 2.24);
      ctx.globalAlpha = 0.48 * gains.halo * pulse;
      ctx.drawImage(sprites.gold, devX - rH * 0.7, devY - rH * 0.78, rH * 1.4, rH * 1.56);
    }

    if (gains.lattice > 0.002) {
      const ox = toX(ORBIT.cx), oy = toY(ORBIT.cy), orx = ORBIT.rx * 0.01 * fr.w, ory = ORBIT.ry * 0.01 * fr.h;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, logicalW, logicalH);
      ctx.ellipse(toX(50), toY(57.5), 0.048 * fr.w, 0.088 * fr.h, 0, 0, TAU, true);
      ctx.clip("evenodd");
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.6 * sc;
      ctx.globalAlpha = 0.62 * gains.lattice;
      ctx.setLineDash([16 * sc, 9 * sc]);
      ctx.lineDashOffset = -state.clock * 24 * live * sc;
      ctx.beginPath(); ctx.ellipse(ox, oy, orx, ory, 0, Math.PI * 0.94, Math.PI * 2.06); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1.4 * sc;
      ctx.globalAlpha = 0.42 * gains.lattice;
      ctx.beginPath(); ctx.ellipse(ox, oy, orx * 0.86, ory * 0.86, 0, Math.PI * 0.96, Math.PI * 2.04); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ox, oy, orx * 1.14, ory * 1.14, 0, Math.PI * 0.96, Math.PI * 2.04); ctx.stroke();
      ctx.strokeStyle = PALETTE.goldPale;
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const a0 = Math.PI * (0.98 + (k / 12) * 1.04);
        const a1 = a0 + 0.14;
        ctx.moveTo(ox + Math.cos(a0) * orx * 0.86, oy + Math.sin(a0) * ory * 0.86);
        ctx.lineTo(ox + Math.cos(a1) * orx * 1.14, oy + Math.sin(a1) * ory * 1.14);
      }
      ctx.stroke();
      ctx.restore();
    }

    const sLx = toX(ART.scarabLeft.x), sLy = toY(ART.scarabLeft.y), sRx = toX(ART.scarabRight.x), sRy = toY(ART.scarabRight.y);
    const cLx = toX(33), cLy = toY(18), cRx = toX(65), cRy = toY(14), data = buf.data;
    for (let i = 0; i < buf.count; i++) {
      const off = i * 4, seed = data[off], phase = data[off + 1];
      if (phase > density) continue;
      const kind = data[off + 2];
      const r1 = hash1(seed * 91.7 + kind * 17.3), r2 = hash1(phase * 73.1 + seed * 41.9), r3 = hash1(seed * 53.3 + phase * 29.7);
      let x = -999, y = -999, size = 0, alpha = 0, sp = sprites.crimson;

      if (kind === 0) {
        const life = fract(phase + clk * (0.042 + 0.048 * r1));
        x = seed * logicalW + Math.sin(clk * (0.35 + 0.45 * r2) + seed * TAU) * (20 + 28 * r3) * sc;
        y = (logicalH + 18) * (1 - life) - 18 * life;
        alpha = smoothstep(0, 0.14, life) * (1 - smoothstep(0.72, 1, life)) * 0.65 * gains.ember;
        size = (7 + 8 * r2) * sc; sp = r3 > 0.62 ? sprites.gold : sprites.crimson;
      } else if (kind === 1 && gains.brazierSparks > 0.002) {
        const bi = Math.min(3, Math.floor(seed * 4)), inner = bi >= 2 ? 0.76 : 1.0;
        const life = fract(phase + clk * (0.24 + 0.26 * r1));
        x = bxArr[bi] + (r2 - 0.5) * 46 * inner * sc * (1 - 0.28 * life) + Math.sin(life * 5.2 + r3 * TAU) * life * 28 * inner * sc;
        y = byArr[bi] - life * (135 + 185 * r3) * inner * sc;
        alpha = smoothstep(0, 0.08, life) * Math.pow(1 - life, 1.15) * 0.85 * gains.brazierSparks;
        size = (13 - 6 * life) * inner * sc; sp = life < 0.42 ? sprites.gold : sprites.crimson;
      } else if (kind === 2 && gains.helix > 0.002) {
        const strand = seed < 0.5 ? 0 : 1, s = fract(phase + clk * (0.30 + 0.16 * r1));
        const theta = s * 17.2788 - clk * 3.4 + strand * Math.PI;
        const env = Math.sin(s * Math.PI) * (0.32 + 1.55 * smoothstep(0.28, 0.85, s));
        const offP = Math.sin(theta) * (64 + 42 * r2) * sc * env;
        x = b0x + hAx * s + hPx * offP; y = b0y + hAy * s + hPy * offP;
        alpha = smoothstep(0, 0.08, s) * (1 - smoothstep(0.86, 1, s)) * (0.64 + 0.36 * Math.cos(theta)) * silAtten2D(x, y) * gains.helix;
        size = (11 + 7 * r2) * sc; sp = strand === 1 ? sprites.gold : sprites.crimson;
      } else if (kind === 3 && gains.scarab > 0.002) {
        const isL = seed < 0.5, s = fract(phase + clk * (0.20 + 0.16 * r1)), inv = 1 - s;
        x = inv * inv * (isL ? sLx : sRx) + 2 * inv * s * (isL ? cLx : cRx) + s * s * b1x;
        y = inv * inv * (isL ? sLy : sRy) + 2 * inv * s * (isL ? cLy : cRy) + s * s * b1y;
        alpha = smoothstep(0, 0.10, s) * (1 - smoothstep(0.82, 1, s)) * 0.80 * gains.scarab;
        size = (8 + 6 * r3) * sc; sp = sprites.gold;
      } else if (kind === 4 && gains.ash > 0.002) {
        const life = fract(phase + (state.t * 0.44 + state.clock * 0.26) * speed * (0.40 + 0.34 * r3));
        x = toX(DEV.cx + (r1 + r2 - 1) * 11) + Math.sin(life * 5.2 + seed * 25) * 28 * life * sc;
        y = toY(DEV.feetY - DEV.heightY * (1 - seed)) - life * (135 + 175 * r3) * sc;
        alpha = smoothstep(0, 0.10, life) * Math.pow(1 - life, 1.15) * 0.85 * gains.ash;
        size = (12 - 5 * life) * sc; sp = life < 0.35 ? sprites.gold : sprites.crimson;
      } else if (kind === 5 && gains.constellation > 0.002) {
        const ang = seed * TAU + clk * (0.24 + 0.22 * r2) * (r3 > 0.5 ? 1 : -1), lift = fract(phase + clk * 0.048);
        x = devX + Math.cos(ang) * (88 + 195 * r1) * sc;
        y = devY + Math.sin(ang) * (32 + 68 * r1) * sc + (0.5 - lift) * 290 * sc;
        alpha = smoothstep(0, 0.16, lift) * (1 - smoothstep(0.78, 1, lift)) * 0.78 * gains.constellation;
        size = (9 + 7 * r2) * sc; sp = r3 > 0.38 ? sprites.gold : sprites.crimson;
      } else if (kind === 6 || kind === 7) {
        const slot = data[off + 3], age = burstTime[slot];
        if (age >= 0 && age < BURST_DURATION) {
          const p = age / BURST_DURATION, bx = burstPos[slot * 2], by = burstPos[slot * 2 + 1];
          if (kind === 6) {
            const ang = seed * TAU + r1 * 0.22 + p * 0.35 * speed;
            const rad = (14 + (122 + 48 * r2) * (1 - (1 - p) ** 3) * burstScale) * sc;
            x = bx + Math.cos(ang) * rad; y = by + Math.sin(ang) * rad;
            alpha = smoothstep(0, 0.08, p) * Math.pow(1 - p, 1.35) * 0.85;
            size = (12 + 6 * r3) * (1 - 0.28 * p) * sc; sp = sprites.rune;
          } else {
            const ang = seed * TAU + r2 * 0.6;
            const dist = (72 + 165 * r1) * burstScale * sc * (1 - Math.exp(-p * 3.2)) * 0.72;
            x = bx + Math.cos(ang) * dist; y = by + Math.sin(ang) * dist - 28 * p * p * sc;
            alpha = smoothstep(0, 0.06, p) * Math.pow(1 - p, 1.55) * 0.90;
            size = (8 + 6 * r3) * (1 - 0.36 * p) * sc; sp = sprites.gold;
          }
        }
      } else if (kind === 8 && gains.ribbonGain > 0.002 && gains.ribbonProg > 0.01) {
        const s = fract(phase + clk * (0.34 + 0.24 * r1)) * gains.ribbonProg, inv = 1 - s;
        x = inv * inv * rp0x + 2 * inv * s * rpcx + s * s * rp2x + (r2 - 0.5) * 14 * sc;
        y = inv * inv * rp0y + 2 * inv * s * rpcy + s * s * rp2y + (r3 - 0.5) * 10 * sc;
        alpha = smoothstep(0, 0.08, s) * 0.85 * gains.ribbonGain;
        size = (8 + 6 * r3) * sc; sp = r2 > 0.45 ? sprites.crimson : sprites.gold;
      }
      if (alpha > 0.01 && size > 0.5) {
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.drawImage(sp, x - size * 0.5, y - size * 0.5, size, size);
      }
    }

    if (gains.shockAlpha > 0.002 && gains.shockRx > 1 && gains.shockRy > 1) {
      const sx = toX(RUNE_CIRCLE.cx), sy = toY(RUNE_CIRCLE.cy);
      const ring = (color, width, alpha) => {
        ctx.globalAlpha = gains.shockAlpha * alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
        ctx.beginPath(); ctx.ellipse(sx, sy, gains.shockRx, gains.shockRy, 0, 0, TAU); ctx.stroke();
      };
      ring(PALETTE.deepCrimson, 52 * sc, 0.22);
      ring(PALETTE.crimson, 26 * sc, 0.48);
      ring(PALETTE.goldPale, 8 * sc, 0.82);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  };
}

export function createVFX(canvas, stageEl, options = {}) {
  const onInvalidated = typeof options.onInvalidated === "function" ? options.onInvalidated : () => {};
  let activeCanvas = canvas, glCanvas = null;
  let mode = "webgl2", gl = null, glRes = null, glLost = false, render2D = null, destroyed = false;
  const glParticles = buildParticleBuffer(GL_COUNTS);
  const burstPos = new Float32Array(BURST_SLOTS * 2);
  const burstTime = new Float32Array(BURST_SLOTS).fill(-1);
  let burstSlot = 0, burstLastMs = null;

  const dims = { logicalW: 1, logicalH: 1, dpr: 1, fr: frameRect(1, 1), diag: 1 };
  const gains = {
    ember: 0.22, brazierGlow: 0.14, brazierSparks: 0.22, eye: 0, caustic: 0.12,
    ribbonGain: 0, ribbonProg: 0, seal: 0, beam: 0, scarab: 0,
    helix: 0, ash: 0, morphFlare: 0, halo: 0, lattice: 0, constellation: 0,
    vigStrength: 0.62, shockRx: 0, shockRy: 0, shockAlpha: 0,
  };
  const stepsL = [ART.stepsLeft.x * 0.01, ART.stepsLeft.y * 0.01, ART.stepsLeft.w * 0.01, ART.stepsLeft.h * 0.01];
  const stepsR = [ART.stepsRight.x * 0.01, ART.stepsRight.y * 0.01, ART.stepsRight.w * 0.01, ART.stepsRight.h * 0.01];

  function loseGL(ctx, res) {
    if (!ctx) return;
    try { releaseGLResources(ctx, res); } catch {}
    try { ctx.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
  }

  function swapCanvas(oldEl) {
    const next = document.createElement("canvas");
    for (const attr of oldEl.attributes) {
      next.setAttribute(attr.name, attr.value);
    }
    next.width = oldEl.width;
    next.height = oldEl.height;
    if (oldEl.parentNode) oldEl.replaceWith(next);
    return next;
  }

  function switchTo2D(hadWebGL = false) {
    const oldGl = gl, oldRes = glRes;
    gl = null; glRes = null; glLost = false;
    mode = "canvas2d";
    if (glCanvas) {
      glCanvas.removeEventListener("webglcontextlost", onContextLost);
      glCanvas.removeEventListener("webglcontextrestored", onContextRestored);
      glCanvas = null;
    }
    if (oldGl) loseGL(oldGl, oldRes);
    // A canvas bound to a WebGL2 context returns null for getContext('2d'); swap only after WebGL acquisition.
    if (hadWebGL && activeCanvas) {
      activeCanvas = swapCanvas(activeCanvas);
    }
    if (!render2D && activeCanvas) render2D = create2DFallback(activeCanvas);
    resize();
  }

  function resize() {
    if (destroyed || !activeCanvas) return;
    const rect = stageEl.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || stageEl.clientWidth || 1);
    const cssH = Math.max(1, rect.height || stageEl.clientHeight || 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.max(1, Math.round(cssW * dpr)), bh = Math.max(1, Math.round(cssH * dpr));
    if (activeCanvas.width !== bw || activeCanvas.height !== bh) {
      activeCanvas.width = bw; activeCanvas.height = bh;
    }
    dims.dpr = dpr; dims.logicalW = bw / dpr; dims.logicalH = bh / dpr;
    dims.fr = frameRect(dims.logicalW, dims.logicalH);
    dims.diag = Math.hypot(dims.logicalW, dims.logicalH);
  }

  function hasActiveBurst() {
    for (let i = 0; i < BURST_SLOTS; i++) {
      if (burstTime[i] >= 0) return true;
    }
    return false;
  }

  function onPointerDown(e) {
    if (destroyed) return;
    if (e.target instanceof Element && e.target.closest(IGNORE_BURST_SEL)) return;
    if (!hasActiveBurst()) burstLastMs = performance.now();
    const rect = stageEl.getBoundingClientRect();
    burstPos[burstSlot * 2] = e.clientX - rect.left;
    burstPos[burstSlot * 2 + 1] = e.clientY - rect.top;
    burstTime[burstSlot] = 0;
    burstSlot = (burstSlot + 1) % BURST_SLOTS;
  }

  function onContextLost(e) { e.preventDefault(); glLost = true; glRes = null; }
  function onContextRestored() {
    if (destroyed || !gl) return;
    try { glRes = initGLResources(gl, glParticles); glLost = false; }
    catch { switchTo2D(true); }
    if (!destroyed) onInvalidated();
  }

  if (!options.forceCanvas2D) {
    try {
      gl = activeCanvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (gl) glRes = initGLResources(gl, glParticles);
      else switchTo2D(false);
    } catch { switchTo2D(Boolean(gl)); }
  } else {
    switchTo2D(false);
  }

  stageEl.addEventListener("pointerdown", onPointerDown, { passive: true });
  if (mode === "webgl2" && activeCanvas) {
    glCanvas = activeCanvas;
    glCanvas.addEventListener("webglcontextlost", onContextLost);
    glCanvas.addEventListener("webglcontextrestored", onContextRestored);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stageEl);
  resize();

  function update(state) {
    if (destroyed) return;
    // Advance pointer bursts on wall-clock time so ripples finish decaying while story playback is paused.
    const nowMs = performance.now();
    const burstDt = burstLastMs === null ? 0 : clamp((nowMs - burstLastMs) / 1000, 0, MAX_BURST_DT);
    burstLastMs = nowMs;
    const burstRate = state.reduced ? 0.65 : 1.0;
    for (let i = 0; i < BURST_SLOTS; i++) {
      if (burstTime[i] >= 0) {
        burstTime[i] += burstDt * burstRate;
        if (burstTime[i] >= BURST_DURATION) burstTime[i] = -1;
      }
    }
    computeGains(state.t, state.reduced, dims.fr, gains);

    if (mode === "canvas2d") { render2D(state, dims, gains, burstPos, burstTime); return; }
    if (!gl || !glRes || glLost || gl.isContextLost()) return;

    const { fr, logicalW, logicalH, dpr } = dims;
    const density = state.reduced ? 0.85 : 1.0, speed = state.reduced ? 0.0 : 1.0, burstScale = state.reduced ? 0.55 : 1.0;
    gl.viewport(0, 0, activeCanvas.width, activeCanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);

    // Pass 1: over-composited vignette + screen-space additive light fields (premultiplied RGBA).
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(glRes.postProg);
    gl.bindVertexArray(glRes.postVao);
    const uf = glRes.uPost;
    gl.uniform2f(uf.uStage, logicalW, logicalH);
    gl.uniform4f(uf.uFrame, fr.x, fr.y, fr.w, fr.h);
    gl.uniform1f(uf.uDpr, dpr); gl.uniform1f(uf.uClock, state.clock);
    gl.uniform1f(uf.uReduced, state.reduced ? 1 : 0);
    gl.uniform1f(uf.uBrazierGlow, gains.brazierGlow); gl.uniform1f(uf.uEyeGain, gains.eye);
    gl.uniform1f(uf.uCausticGain, gains.caustic); gl.uniform1f(uf.uRibbonGain, gains.ribbonGain);
    gl.uniform1f(uf.uRibbonProg, gains.ribbonProg); gl.uniform1f(uf.uSealGain, gains.seal);
    gl.uniform1f(uf.uBeamGain, gains.beam); gl.uniform1f(uf.uHelixGain, gains.helix);
    gl.uniform1f(uf.uMorphFlare, gains.morphFlare); gl.uniform1f(uf.uHaloGain, gains.halo);
    gl.uniform1f(uf.uLatticeGain, gains.lattice); gl.uniform1f(uf.uVigStrength, gains.vigStrength);
    gl.uniform1f(uf.uShockRx, gains.shockRx); gl.uniform1f(uf.uShockRy, gains.shockRy);
    gl.uniform1f(uf.uShockAlpha, gains.shockAlpha);
    gl.uniform4f(uf.uStepsLeft, stepsL[0], stepsL[1], stepsL[2], stepsL[3]);
    gl.uniform4f(uf.uStepsRight, stepsR[0], stepsR[1], stepsR[2], stepsR[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2: premultiplied additive particles layered cleanly over the post pass.
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(glRes.ptProg);
    gl.bindVertexArray(glRes.ptVao);
    const up = glRes.uPt;
    gl.uniform2f(up.uStage, logicalW, logicalH);
    gl.uniform4f(up.uFrame, fr.x, fr.y, fr.w, fr.h);
    gl.uniform1f(up.uDpr, dpr); gl.uniform1f(up.uTime, state.t); gl.uniform1f(up.uClock, state.clock);
    gl.uniform1f(up.uDensity, density); gl.uniform1f(up.uSpeed, speed); gl.uniform1f(up.uBurstScale, burstScale);
    gl.uniform1f(up.uEmberGain, gains.ember); gl.uniform1f(up.uBrazierSparks, gains.brazierSparks);
    gl.uniform1f(up.uHelixGain, gains.helix); gl.uniform1f(up.uScarabGain, gains.scarab);
    gl.uniform1f(up.uAshGain, gains.ash); gl.uniform1f(up.uConstellationGain, gains.constellation);
    gl.uniform1f(up.uRibbonGain, gains.ribbonGain); gl.uniform1f(up.uRibbonProg, gains.ribbonProg);
    gl.uniform2fv(up.uBurstPos, burstPos); gl.uniform1fv(up.uBurstTime, burstTime);
    gl.drawArrays(gl.POINTS, 0, glParticles.count);
    gl.bindVertexArray(null);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    ro.disconnect();
    stageEl.removeEventListener("pointerdown", onPointerDown);
    if (glCanvas) {
      glCanvas.removeEventListener("webglcontextlost", onContextLost);
      glCanvas.removeEventListener("webglcontextrestored", onContextRestored);
      glCanvas = null;
    }
    loseGL(gl, glRes);
    gl = null; glRes = null; render2D = null; activeCanvas = null;
  }

  return { update, resize, destroy, hasActiveBurst, get mode() { return mode; } };
}
