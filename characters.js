import { ART, DEV, RUNE_CIRCLE, SEAL, ORBIT, frameRect } from "./layout.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const TAU = Math.PI * 2;

const P = Object.freeze({
  ink: "#080507",
  onyx: "#140b0e",
  onyxMid: "#241319",
  clothDark: "#0f0c12",
  clothMid: "#1e1924",
  clothLit: "#302a3a",
  oxblood: "#6a0610",
  crimson: "#d91424",
  crimsonHot: "#ff2e3d",
  gold: "#e6b34b",
  bronze: "#a87624",
  goldPale: "#f3d9a4",
  skinLit: "#a65c3e",
  skinMid: "#783c26",
  skinShade: "#461e15",
  skinDeep: "#1e0c0a",
  cyan: "#7fffd4",
  cyanMid: "#3ddc97",
  cyanPale: "#d8fff3",
  cyanDeep: "#0a2a22",
});

const RUNE_TEXTS = Object.freeze([
  "any",
  "null",
  "NaN",
  "YAML",
  "segfault",
  "node_modules",
  "TODO: fix race",
]);

const NODE_DEFS = Object.freeze([
  { label: "fn", kind: "text" },
  { label: "needs", kind: "text" },
  { label: "provide", kind: "text" },
  { label: "race", kind: "text" },
  { label: "@derive", kind: "text" },
  { label: "verify", kind: "text" },
  { label: "0.2s", kind: "text" },
  { label: "", kind: "scarab" },
]);

const GLASS_SHARDS = Object.freeze([
  { x: 222, y: 174, vx: -92, vy: -76, rot: -290, s: 1.0, pts: "0,-7 9,-1 -2,6" },
  { x: 234, y: 170, vx: -48, vy: -108, rot: 230, s: 0.9, pts: "-6,-4 7,-6 3,7" },
  { x: 248, y: 176, vx: 86, vy: -84, rot: 310, s: 1.05, pts: "-4,-8 8,2 -5,5" },
  { x: 256, y: 180, vx: 122, vy: -46, rot: -260, s: 0.88, pts: "-7,-3 6,-5 4,6" },
  { x: 228, y: 182, vx: -116, vy: -24, rot: -340, s: 0.82, pts: "-5,-5 7,0 -1,6" },
  { x: 242, y: 168, vx: 26, vy: -118, rot: 195, s: 0.85, pts: "0,-8 6,3 -6,4" },
  { x: 252, y: 184, vx: 72, vy: -18, rot: 270, s: 0.78, pts: "-6,-4 5,2 -3,7" },
  { x: 218, y: 179, vx: -68, vy: -42, rot: 215, s: 0.76, pts: "-4,-6 6,-1 0,6" },
]);

const HOOD_SHARDS = Object.freeze([
  { x: 158, y: 248, vx: -124, vy: -86, rot: -240, delay: 0.0, fill: P.clothMid, rim: P.crimsonHot, pts: "-14,-8 10,-12 14,5 -7,11" },
  { x: 218, y: 240, vx: 118, vy: -92, rot: 265, delay: 0.05, fill: P.clothDark, rim: P.gold, pts: "-12,-9 13,-7 8,10 -10,8" },
  { x: 142, y: 296, vx: -138, vy: -32, rot: -310, delay: 0.1, fill: P.clothDark, rim: P.crimsonHot, pts: "-16,-6 12,-9 11,8 -9,12" },
  { x: 234, y: 286, vx: 134, vy: -38, rot: 280, delay: 0.14, fill: P.clothLit, rim: P.goldPale, pts: "-10,-10 14,-4 9,10 -12,6" },
  { x: 168, y: 344, vx: -102, vy: 22, rot: -210, delay: 0.2, fill: P.clothMid, rim: P.gold, pts: "-13,-7 11,-8 12,8 -8,10" },
  { x: 224, y: 348, vx: 108, vy: 18, rot: 230, delay: 0.24, fill: P.clothDark, rim: P.crimsonHot, pts: "-11,-9 12,-5 10,9 -10,7" },
  { x: 184, y: 224, vx: -84, vy: -108, rot: -280, delay: 0.08, fill: P.crimson, rim: P.goldPale, pts: "0,-10 9,2 -2,9 -9,-2" },
  { x: 204, y: 268, vx: 88, vy: -76, rot: 245, delay: 0.16, fill: P.gold, rim: P.goldPale, pts: "-8,-7 9,-4 4,9 -7,4" },
  { x: 174, y: 312, vx: -72, vy: -52, rot: -185, delay: 0.26, fill: P.crimsonHot, rim: P.gold, pts: "-7,-8 8,-2 2,8 -8,3" },
  { x: 210, y: 316, vx: 76, vy: -48, rot: 195, delay: 0.22, fill: P.gold, rim: P.crimsonHot, pts: "-6,-9 9,1 -1,8 -8,-1" },
]);

const GLITCH_SPARKS = Object.freeze([
  { x: 262, y: 320, dx: 18, rise: 64, period: 2.3, phase: 0.05, s: 1.0 },
  { x: 286, y: 306, dx: -14, rise: 78, period: 2.9, phase: 0.28, s: 0.85 },
  { x: 306, y: 316, dx: 24, rise: 58, period: 2.1, phase: 0.51, s: 0.9 },
  { x: 274, y: 334, dx: 10, rise: 72, period: 2.6, phase: 0.72, s: 0.75 },
  { x: 322, y: 304, dx: 16, rise: 66, period: 2.4, phase: 0.14, s: 0.8 },
  { x: 296, y: 328, dx: -10, rise: 54, period: 2.8, phase: 0.86, s: 0.7 },
]);

// Regular icosahedron (12 vertices, 20 faces) for Chad's summoned Blood+AI relic.
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_NORM = Math.hypot(1, PHI);
const ICO_VERTS = Object.freeze(
  [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
  ].map(([x, y, z]) => Object.freeze([x / ICO_NORM, y / ICO_NORM, z / ICO_NORM]))
);
const ICO_FACES = Object.freeze([
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]);

const CAPE_SAMPLES = 24;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function smoothstep(edge0, edge1, x) {
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

function fract(x) {
  return x - Math.floor(x);
}

function svgEl(tag, attrs = {}, children = []) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child) el.appendChild(child);
  }
  return el;
}

function pathEl(d, fill, stroke = P.ink, sw = 2.0, extra = {}) {
  const attrs = { d, fill, ...extra };
  if (stroke && sw > 0) {
    attrs.stroke = stroke;
    attrs["stroke-width"] = sw;
    attrs["stroke-linejoin"] = extra["stroke-linejoin"] || "round";
    attrs["stroke-linecap"] = extra["stroke-linecap"] || "round";
  }
  return svgEl("path", attrs);
}

function strokeEl(d, stroke, sw = 1.9, extra = {}) {
  return svgEl("path", {
    d,
    fill: "none",
    stroke,
    "stroke-width": sw,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...extra,
  });
}

function htmlEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function gradEl(tag, attrs, stops) {
  return svgEl(
    tag,
    attrs,
    stops.map(([offset, color, opacity = 1]) =>
      svgEl("stop", { offset, "stop-color": color, "stop-opacity": opacity })
    )
  );
}

function createRigStyles() {
  const style = document.createElement("style");
  style.dataset.charactersRig = "1";
  style.textContent = [
    ".rig-stage{position:absolute;inset:0;container-type:size;pointer-events:none;overflow:hidden;user-select:none}",
    ".rig-layer{position:absolute;left:0;top:0;pointer-events:none;transform:translate3d(0,0,0)}",
    ".rig-dais{z-index:1;overflow:visible}",
    ".rig-dais-spin{width:100%;height:100%;display:block;overflow:visible;transform-origin:50% 50%;transform:rotateZ(0deg)}",
    ".rig-halo{z-index:2;overflow:visible;transform-origin:50% 50%}",
    ".rig-seal{z-index:3;overflow:visible;transform-origin:50% 50%}",
    ".rig-dev{z-index:4;overflow:visible;transform-origin:50% 100%}",
    `.rig-rune{z-index:5;font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-weight:700;font-size:clamp(11px,0.72cqw,13px);line-height:1;letter-spacing:0.03em;white-space:nowrap;color:${P.cyanPale};text-shadow:0 0 8px rgba(61,220,151,0.55),0 1px 2px ${P.ink},0 0 2px ${P.ink}}`,
    ".rig-node{z-index:6;height:22px;min-width:22px;padding:0 14px;display:grid;place-items:center;filter:drop-shadow(0 0 4px rgba(8,5,7,0.98)) drop-shadow(0 0 2px rgba(8,5,7,1))}",
    ".rig-node--scarab{padding:0}",
    ".rig-node-gem{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
    `.rig-node-label{position:relative;font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-weight:800;font-size:0.625rem;line-height:1;letter-spacing:0.01em;color:#fff6dc;text-shadow:0 1px 2px ${P.ink},0 0 3px ${P.ink},0 0 6px rgba(217,20,36,0.95);white-space:nowrap}`,
    ".rig-node-scarab{position:relative;width:14px;height:14px;overflow:visible}",
    "@media (max-width:720px),(orientation:portrait){.rig-node{height:20px;min-width:20px;padding:0 12px}.rig-node--scarab{padding:0}.rig-node-label{font-size:0.5625rem}.rig-node-scarab{width:12px;height:12px}}",
  ].join("\n");
  return style;
}

function buildDevDefs() {
  return svgEl("defs", {}, [
    gradEl("linearGradient", { id: "hm-gold", x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
      ["0%", P.goldPale],
      ["35%", P.gold],
      ["100%", P.bronze],
    ]),
    gradEl("linearGradient", { id: "hm-gold-v", x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, [
      ["0%", P.goldPale],
      ["45%", P.gold],
      ["100%", P.bronze],
    ]),
    gradEl("linearGradient", { id: "hm-crimson", x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
      ["0%", P.crimsonHot],
      ["45%", P.crimson],
      ["100%", P.oxblood],
    ]),
    gradEl("linearGradient", { id: "hm-crimson-v", x1: "15%", y1: "0%", x2: "85%", y2: "100%" }, [
      ["0%", P.crimson],
      ["48%", "#8a0813"],
      ["100%", "#240206"],
    ]),
    gradEl("linearGradient", { id: "hm-obsidian", x1: "8%", y1: "0%", x2: "92%", y2: "100%" }, [
      ["0%", "#231218"],
      ["42%", P.onyx],
      ["100%", P.ink],
    ]),
    gradEl("linearGradient", { id: "hm-armor-bevel", x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
      ["0%", "#321822"],
      ["38%", P.onyx],
      ["100%", P.ink],
    ]),
    gradEl("linearGradient", { id: "hm-hoodie", x1: "8%", y1: "0%", x2: "92%", y2: "100%" }, [
      ["0%", P.clothLit],
      ["42%", P.clothMid],
      ["100%", P.clothDark],
    ]),
    gradEl("linearGradient", { id: "hm-pants", x1: "10%", y1: "0%", x2: "90%", y2: "100%" }, [
      ["0%", "#1e1b26"],
      ["52%", "#110e16"],
      ["100%", P.ink],
    ]),
    gradEl("linearGradient", { id: "hm-skin-weak", x1: "85%", y1: "85%", x2: "15%", y2: "10%" }, [
      ["0%", P.skinMid],
      ["48%", P.skinShade],
      ["100%", P.skinDeep],
    ]),
    gradEl("linearGradient", { id: "hm-skin-chad", x1: "6%", y1: "14%", x2: "94%", y2: "86%" }, [
      ["0%", P.skinLit],
      ["34%", P.skinMid],
      ["70%", P.skinShade],
      ["100%", P.skinDeep],
    ]),
    gradEl("linearGradient", { id: "hm-hair", x1: "8%", y1: "0%", x2: "92%", y2: "100%" }, [
      ["0%", "#24131b"],
      ["44%", "#0f070b"],
      ["100%", P.ink],
    ]),
    gradEl("linearGradient", { id: "hm-rim-l", x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
      ["0%", P.crimsonHot],
      ["60%", P.crimson],
      ["100%", P.oxblood],
    ]),
    gradEl("radialGradient", { id: "hm-floor-shadow", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.ink, 0.9],
      ["64%", P.ink, 0.58],
      ["100%", P.ink, 0],
    ]),
    gradEl("radialGradient", { id: "hm-laptop-screen", cx: "46%", cy: "42%", r: "65%" }, [
      ["0%", P.cyanPale, 0.98],
      ["36%", P.cyan, 0.94],
      ["72%", P.cyanMid, 0.9],
      ["100%", P.cyanDeep, 0.96],
    ]),
    gradEl("radialGradient", { id: "hm-cyan-spill", cx: "56%", cy: "68%", r: "55%" }, [
      ["0%", P.cyan, 0.46],
      ["42%", P.cyanMid, 0.22],
      ["78%", P.cyanMid, 0.05],
      ["100%", P.cyanMid, 0],
    ]),
    gradEl("radialGradient", { id: "hm-face-cyan", cx: "76%", cy: "78%", r: "62%" }, [
      ["0%", P.cyan, 0.56],
      ["46%", P.cyanMid, 0.24],
      ["100%", P.cyanMid, 0],
    ]),
    gradEl("radialGradient", { id: "hm-aura-morph", cx: "50%", cy: "46%", r: "52%" }, [
      ["0%", P.crimsonHot, 0.45],
      ["46%", P.crimson, 0.2],
      ["76%", P.gold, 0.08],
      ["100%", P.crimson, 0],
    ]),
    gradEl("radialGradient", { id: "hm-crest-bloom", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.94],
      ["28%", P.gold, 0.62],
      ["62%", P.crimsonHot, 0.28],
      ["100%", P.crimson, 0],
    ]),
    gradEl("radialGradient", { id: "hm-eye-flare", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.95],
      ["28%", P.crimsonHot, 0.85],
      ["64%", P.crimson, 0.34],
      ["100%", P.crimson, 0],
    ]),
    gradEl("radialGradient", { id: "hm-ico-core", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.94],
      ["32%", P.crimsonHot, 0.66],
      ["68%", P.crimson, 0.22],
      ["100%", P.crimson, 0],
    ]),
    gradEl("radialGradient", { id: "hm-fissure", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.94],
      ["40%", P.crimsonHot, 0.58],
      ["100%", P.crimson, 0],
    ]),
  ]);
}

function drawWeakDeveloper() {
  const root = svgEl("g", { class: "weak-root" });

  const legs = svgEl("g", { class: "weak-legs" }, [
    pathEl("M134,436 C122,478 124,530 132,596 L178,598 C184,548 188,498 192,442 Z", "url(#hm-pants)", P.ink, 2.0),
    pathEl("M188,440 C190,486 198,538 206,600 L256,598 C258,546 248,494 236,442 Z", "url(#hm-pants)", P.ink, 2.0),
    pathEl("M135,446 C144,484 148,536 146,594 L132,594 C126,536 126,482 135,446 Z", P.ink, null, 0, { opacity: 0.68 }),
    pathEl("M226,448 C238,494 244,542 242,596 L255,596 C256,544 246,492 236,446 Z", P.ink, null, 0, { opacity: 0.6 }),
    strokeEl("M134,514 C150,524 166,518 178,506 M136,568 C154,578 168,574 178,566 M196,516 C216,528 236,522 250,508 M204,574 C222,584 240,578 254,570", P.ink, 1.8),
    strokeEl("M129,456 C122,498 124,546 131,590", P.crimsonHot, 1.8, { opacity: 0.8 }),
    strokeEl("M238,468 C246,498 252,534 252,566", P.cyanMid, 1.4, { opacity: 0.48 }),
    pathEl("M126,594 C146,590 166,594 182,602 C188,610 188,622 182,634 L108,634 C102,626 108,612 126,594 Z", "#23202a", P.ink, 2.0),
    pathEl("M202,596 C222,592 246,596 266,610 C278,618 282,628 274,636 L200,636 C196,626 196,610 202,596 Z", "#26232e", P.ink, 2.0),
    pathEl("M108,628 L184,628 L182,635 L108,635 Z M200,629 L276,629 L274,636 L200,636 Z", "#494352", P.ink, 1.5),
    strokeEl("M114,627 L178,627 M204,628 L272,628", P.goldPale, 1.2, { opacity: 0.45 }),
    strokeEl("M142,604 L158,608 M136,612 L154,616 M232,604 L248,610 M238,612 L254,618", P.ink, 1.4),
  ]);

  const spine = svgEl("g", { class: "weak-spine" });

  const hoodie = svgEl("g", { class: "weak-hoodie" }, [
    pathEl("M134,242 C136,204 170,188 210,198 C224,202 232,216 226,236 C202,248 164,254 134,242 Z", P.clothDark, P.ink, 2.0),
    pathEl("M144,236 C152,212 178,202 208,210 C196,226 172,238 144,236 Z", P.ink, null, 0, { opacity: 0.72 }),
    pathEl(
      "M136,244 C112,268 106,322 116,386 C120,414 126,436 134,450 C172,458 214,456 244,444 C252,412 254,368 248,324 C244,284 238,248 222,232 C194,226 160,230 136,244 Z",
      "url(#hm-hoodie)",
      P.ink,
      2.1
    ),
    pathEl(
      "M136,248 C114,274 110,326 120,388 C124,412 130,432 138,446 L166,446 C154,404 148,342 156,282 C160,262 152,250 136,248 Z",
      P.ink,
      null,
      0,
      { opacity: 0.68 }
    ),
    pathEl("M164,376 C192,382 222,378 242,368 L238,426 C210,436 178,436 154,424 Z", P.clothDark, P.ink, 1.8),
    strokeEl(
      "M130,308 C154,322 182,318 206,304 M126,356 C152,370 184,366 210,352 M162,254 C178,274 198,284 224,282 M136,432 C170,444 208,442 242,430",
      P.ink,
      1.8
    ),
    strokeEl("M212,240 C216,272 214,302 220,326 M226,242 C234,270 236,294 234,312", "#726c80", 1.7),
    strokeEl("M142,234 C118,262 110,314 118,378 C122,404 126,426 133,442", "url(#hm-rim-l)", 2.4, { opacity: 0.95 }),
    strokeEl("M142,216 C158,198 184,193 206,198", P.crimsonHot, 1.9, { opacity: 0.86 }),
    strokeEl("M232,258 C244,288 248,324 246,362", P.cyan, 1.7, { opacity: 0.68 }),
  ]);

  const arms = svgEl("g", { class: "weak-arms" }, [
    pathEl("M224,254 C248,276 264,310 270,350 L246,356 C242,324 232,296 218,276 Z", P.clothDark, P.ink, 1.9),
    pathEl(
      "M148,264 C132,304 134,348 158,374 C182,390 218,386 248,374 L244,352 C216,358 190,358 176,348 C166,332 166,302 178,274 Z",
      "url(#hm-hoodie)",
      P.ink,
      2.0
    ),
    strokeEl("M144,322 C156,338 174,344 192,340 M162,366 C188,376 216,372 242,364", P.ink, 1.7),
    strokeEl("M142,276 C134,308 136,340 152,364", P.crimsonHot, 1.8, { opacity: 0.82 }),
    strokeEl("M188,356 C210,358 228,356 244,352", P.cyan, 1.5, { opacity: 0.72 }),
    pathEl("M242,354 C256,348 272,350 282,360 L276,372 C264,372 252,374 240,372 Z", "url(#hm-skin-weak)", P.ink, 1.8),
    pathEl("M264,344 C276,340 290,342 298,350 L292,360 C282,360 272,360 262,358 Z", P.skinShade, P.ink, 1.7),
    strokeEl("M248,354 C260,350 272,352 280,359 M268,345 C278,343 288,344 295,350", P.cyan, 1.3, { opacity: 0.88 }),
  ]);

  const laptop = svgEl("g", { class: "weak-laptop" }, [
    svgEl("ellipse", { cx: 280, cy: 312, rx: 90, ry: 80, fill: "url(#hm-cyan-spill)" }),
    pathEl("M268,284 L344,296 L324,366 L252,352 Z", P.onyx, P.ink, 2.0),
    pathEl("M273,290 L337,300 L319,359 L258,347 Z", "url(#hm-laptop-screen)", P.ink, 1.5),
    strokeEl("M276,304 L318,310 M274,314 L326,322 M270,324 L308,330 M267,334 L314,342", "#0f4738", 1.8, { opacity: 0.72 }),
    strokeEl("M314,304 L302,324 L316,340 L306,356 M302,324 L282,318 M302,324 L328,320 M302,324 L288,344", P.ink, 1.4),
    strokeEl("M313,305 L301,324 L315,340", P.cyanPale, 0.9, { opacity: 0.92 }),
    pathEl("M246,352 L324,366 L296,386 L220,370 Z", "#1b1922", P.ink, 2.0),
    pathEl("M248,356 L316,368 L294,381 L228,368 Z", "#111017", null, 0),
    strokeEl("M242,362 L298,373 M234,367 L292,378", P.cyanMid, 1.1, { opacity: 0.58 }),
    strokeEl("M344,296 L324,366", P.gold, 1.4, { opacity: 0.62 }),
  ]);

  const wires = svgEl("g", { class: "weak-wires" }, [
    strokeEl("M318,368 C346,374 358,346 346,326 C338,312 360,298 372,316", P.ink, 2.4),
    strokeEl("M318,368 C346,374 358,346 346,326 C338,312 360,298 372,316", P.cyanMid, 1.2, { opacity: 0.8 }),
    strokeEl("M296,384 C312,412 344,418 356,396 C364,380 350,364 368,354", P.ink, 2.2),
    strokeEl("M296,384 C312,412 344,418 356,396 C364,380 350,364 368,354", P.cyan, 1.0, { opacity: 0.66 }),
    strokeEl("M242,374 C224,398 250,424 276,416 C292,410 302,428 320,426", P.cyanMid, 1.1, { opacity: 0.55 }),
  ]);

  const sparkGroup = svgEl("g", { class: "weak-sparks" });
  const sparks = GLITCH_SPARKS.map((spec) => {
    const el = svgEl("polygon", {
      points: "0,-5 3,0 0,5 -3,0",
      fill: P.cyan,
      stroke: P.cyanPale,
      "stroke-width": 0.8,
      opacity: 0,
    });
    sparkGroup.appendChild(el);
    return { el, spec };
  });

  const head = svgEl("g", { class: "weak-head" });

  const headSculpt = svgEl("g", {}, [
    pathEl("M188,210 C196,222 204,234 214,242 L236,232 C228,218 222,206 218,196 Z", P.skinDeep, P.ink, 1.9),
    pathEl(
      "M192,138 C210,122 246,126 258,148 C264,164 264,180 268,192 L258,196 C256,210 248,224 234,230 C216,234 198,222 190,204 C182,184 182,156 192,138 Z",
      "url(#hm-skin-weak)",
      P.ink,
      2.0
    ),
    pathEl("M192,140 C184,158 184,186 194,206 C202,222 216,230 228,228 C214,218 206,196 206,172 C206,156 200,146 192,140 Z", P.ink, null, 0, { opacity: 0.64 }),
    pathEl(
      "M208,162 C228,154 252,158 264,174 L267,191 L258,196 C256,210 248,222 234,228 C218,230 206,218 204,200 Z",
      "url(#hm-face-cyan)",
      null,
      0
    ),
    pathEl("M194,172 C186,174 186,192 196,196", P.skinShade, P.ink, 1.8),
    strokeEl("M226,162 L242,166 M250,166 L262,165", P.ink, 2.0),
    strokeEl("M248,184 L256,194 L249,197", P.ink, 1.6),
    strokeEl("M238,210 C244,208 250,209 254,212", P.ink, 1.7),
    strokeEl("M236,227 C248,223 256,212 258,198", P.cyan, 1.6, { opacity: 0.78 }),
    pathEl(
      "M184,182 C172,158 176,126 204,114 C226,104 254,112 266,132 C272,144 268,156 262,160 L254,144 L244,158 L236,142 L222,160 L216,146 L202,168 L196,158 L190,186 Z",
      "url(#hm-hair)",
      P.ink,
      2.0
    ),
    pathEl("M202,116 C192,104 176,106 168,118 C182,114 192,118 200,124 Z M234,110 C244,98 258,100 264,112 C252,108 244,112 238,118 Z", "url(#hm-hair)", P.ink, 1.7),
    strokeEl("M180,148 C180,128 196,114 218,112 C234,110 248,114 258,122", P.crimsonHot, 2.0, { opacity: 0.9 }),
    strokeEl("M254,146 L262,158", P.cyan, 1.3, { opacity: 0.58 }),
  ]);

  const glasses = svgEl("g", { class: "weak-glasses" }, [
    pathEl("M218,167 L246,170 L243,184 L216,181 Z", "rgba(127, 255, 212, 0.2)", P.ink, 2.1),
    pathEl("M251,170 L266,168 L265,182 L250,183 Z", "rgba(127, 255, 212, 0.16)", P.ink, 2.0),
    strokeEl("M246,174 L251,174 M218,171 L195,175", P.ink, 2.0),
    pathEl("M225,169 L234,170 L226,181 L220,180 Z", P.cyanPale, null, 0, { opacity: 0.9 }),
    strokeEl("M258,170 L255,177 L262,181", P.goldPale, 1.0, { opacity: 0.72 }),
  ]);

  const glassCrimson = svgEl("g", { class: "weak-glass-crimson", opacity: 0 }, [
    pathEl("M220,175 L242,177 L241,182 L219,180 Z", P.crimsonHot, null, 0, { opacity: 0.54 }),
    pathEl("M252,175 L264,174 L263,180 L251,181 Z", P.crimsonHot, null, 0, { opacity: 0.46 }),
  ]);

  const splitGlow = svgEl("g", { class: "weak-split", opacity: 0 }, [
    svgEl("ellipse", { cx: 192, cy: 324, rx: 46, ry: 92, fill: "url(#hm-fissure)" }),
    strokeEl("M196,236 L184,274 L208,308 L182,348 L206,388 L194,436", P.goldPale, 3.8),
    strokeEl("M196,236 L208,278 L184,316 L210,356 L190,404", P.crimsonHot, 2.4),
  ]);

  head.append(headSculpt, glasses, glassCrimson);
  spine.append(hoodie, splitGlow, arms, laptop, wires, sparkGroup, head);
  root.append(legs, spine);

  return { root, spine, head, glasses, glassCrimson, laptop, wires, sparks, splitGlow };
}

function drawMorphShards() {
  const glassGroup = svgEl("g", { class: "glass-shards" });
  const glassItems = GLASS_SHARDS.map((spec) => {
    const el = svgEl("polygon", {
      points: spec.pts,
      fill: P.goldPale,
      stroke: P.gold,
      "stroke-width": 1.6,
      "stroke-linejoin": "round",
      opacity: 0,
    });
    glassGroup.appendChild(el);
    return { el, spec };
  });

  const hoodGroup = svgEl("g", { class: "hood-shards" });
  const hoodItems = HOOD_SHARDS.map((spec) => {
    const el = svgEl("polygon", {
      points: spec.pts,
      fill: spec.fill,
      stroke: spec.rim,
      "stroke-width": 1.8,
      "stroke-linejoin": "round",
      opacity: 0,
    });
    hoodGroup.appendChild(el);
    return { el, spec };
  });

  return { glassGroup, glassItems, hoodGroup, hoodItems };
}

function drawChadDeveloper() {
  const root = svgEl("g", { class: "chad-root", opacity: 0 });

  const cape = svgEl("g", { class: "chad-cape", opacity: 0 });
  const capeOuter = pathEl("M106,158 L278,158 L412,584 L-26,584 Z", "url(#hm-obsidian)", P.ink, 2.2);
  const capeLining = pathEl("M122,166 L266,166 L362,566 L24,566 Z", "url(#hm-crimson-v)", P.ink, 1.9);
  const capeFoldL = pathEl("M116,174 L172,174 L120,564 L32,576 Z", P.ink, null, 0, { opacity: 0.56 });
  const capeFoldR = pathEl("M224,174 L274,174 L358,568 L266,554 Z", P.ink, null, 0, { opacity: 0.44 });
  const capeGoldTrim = strokeEl("M24,566 L362,566", "url(#hm-gold)", 4.6);
  const capeRimL = strokeEl("M106,158 L-26,584", P.crimsonHot, 2.4, { opacity: 0.94 });
  const capeRimR = strokeEl("M278,158 L412,584", P.gold, 2.1, { opacity: 0.86 });
  cape.append(capeOuter, capeLining, capeFoldL, capeFoldR, capeGoldTrim, capeRimL, capeRimR);

  const legs = svgEl("g", { class: "chad-legs" }, [
    pathEl("M132,374 C108,424 94,474 90,518 L156,522 C166,474 176,424 184,376 Z", "url(#hm-obsidian)", P.ink, 2.2),
    pathEl("M202,376 C214,424 228,472 242,518 L302,510 C292,464 278,418 258,374 Z", "url(#hm-obsidian)", P.ink, 2.2),
    pathEl("M148,382 L182,380 C174,426 164,474 156,518 L134,518 C142,472 146,426 148,382 Z", P.ink, null, 0, { opacity: 0.6 }),
    pathEl("M206,382 L236,382 C248,426 258,472 266,514 L242,516 C228,472 216,426 206,382 Z", P.ink, null, 0, { opacity: 0.52 }),
    strokeEl("M104,436 C126,448 144,442 162,428 M224,434 C248,448 270,442 288,428", P.ink, 1.8),
    strokeEl("M130,384 C110,428 98,470 93,512", P.crimsonHot, 2.2, { opacity: 0.92 }),
    strokeEl("M260,384 C276,424 290,464 298,506", P.gold, 1.9, { opacity: 0.84 }),

    pathEl("M90,506 L124,480 L158,506 L150,606 L88,606 Z", "url(#hm-armor-bevel)", P.ink, 2.2),
    pathEl("M98,506 L124,484 L150,506 L124,540 Z", "url(#hm-gold)", P.ink, 1.8),
    pathEl("M112,506 L124,492 L136,506 L124,526 Z", "url(#hm-crimson)", P.goldPale, 1.1),
    pathEl("M88,596 L150,596 L154,626 C154,634 144,638 128,638 L60,638 C52,630 66,612 88,596 Z", "url(#hm-obsidian)", P.ink, 2.2),
    pathEl("M92,604 L142,604 L136,622 L72,625 Z", "url(#hm-gold)", P.ink, 1.6),
    strokeEl("M90,514 L88,594 M66,626 L90,602", P.crimsonHot, 2.0, { opacity: 0.9 }),

    pathEl("M240,504 L272,480 L304,504 L310,606 L248,606 Z", "url(#hm-armor-bevel)", P.ink, 2.2),
    pathEl("M248,504 L272,484 L296,504 L272,538 Z", "url(#hm-gold)", P.ink, 1.8),
    pathEl("M262,504 L272,492 L282,504 L272,524 Z", "url(#hm-crimson)", P.goldPale, 1.1),
    pathEl("M248,596 L310,596 C332,612 346,628 338,638 L260,638 C248,638 244,630 248,596 Z", "url(#hm-obsidian)", P.ink, 2.2),
    pathEl("M256,604 L306,604 L322,625 L262,622 Z", "url(#hm-gold)", P.ink, 1.6),
    strokeEl("M302,512 L308,594 M310,602 L334,626", P.goldPale, 1.9, { opacity: 0.86 }),

    pathEl(
      "M128,364 L256,364 C272,404 282,440 284,472 C258,480 232,474 206,456 L182,456 C158,476 130,484 102,474 C106,442 116,404 128,364 Z",
      "url(#hm-crimson-v)",
      P.ink,
      2.2
    ),
    strokeEl("M108,464 C134,472 156,466 178,448 M208,448 C232,464 256,470 280,464", "url(#hm-gold)", 3.4),
    pathEl("M168,368 L212,368 L202,492 L184,522 L168,490 Z", "url(#hm-obsidian)", P.gold, 2.2),
    svgEl("polygon", { points: "189,408 201,434 189,460 177,434", fill: "url(#hm-crimson)", stroke: P.goldPale, "stroke-width": 1.6 }),
    strokeEl("M189,414 L196,434 L189,452", P.goldPale, 1.0, { opacity: 0.72 }),
  ]);

  const torso = svgEl("g", { class: "chad-torso" });

  const leftArm = svgEl("g", { class: "chad-arm-l" }, [
    pathEl("M96,196 C64,234 54,276 62,322 L104,316 C102,280 110,246 126,214 Z", "url(#hm-skin-chad)", P.ink, 2.2),
    pathEl("M96,218 C88,252 88,284 94,316 L106,314 C104,280 112,248 126,214 Z", P.skinDeep, null, 0, { opacity: 0.72 }),
    strokeEl("M74,264 C84,278 94,280 102,272", P.ink, 1.8),
    pathEl("M58,312 L106,306 L108,362 L66,370 Z", "url(#hm-armor-bevel)", P.ink, 2.2),
    pathEl("M60,314 L104,308 L104,324 L62,330 Z M66,352 L106,346 L106,362 L68,368 Z", "url(#hm-gold)", P.ink, 1.6),
    svgEl("polygon", { points: "84,326 92,340 84,352 76,340", fill: "url(#hm-crimson)", stroke: P.goldPale, "stroke-width": 1.3 }),
    pathEl("M64,368 L106,362 C114,374 112,392 100,402 L72,406 C60,398 56,382 64,368 Z", "url(#hm-skin-chad)", P.ink, 2.1),
    strokeEl("M72,384 L104,380 M76,395 L98,392 M88,366 C98,372 100,384 92,390", P.ink, 1.8),
    strokeEl("M90,204 C66,238 58,280 63,318 M62,370 C58,382 62,396 72,404", P.crimsonHot, 2.2, { opacity: 0.94 }),
  ]);

  const rightArm = svgEl("g", { class: "chad-arm-r" }, [
    pathEl("M274,190 C306,218 320,256 312,298 L280,290 C282,258 274,234 256,212 Z", "url(#hm-skin-chad)", P.ink, 2.2),
    pathEl("M264,218 C278,242 282,268 280,290 L296,294 C298,266 292,238 274,212 Z", P.skinDeep, null, 0, { opacity: 0.65 }),
    pathEl("M280,290 C298,274 316,248 328,220 L352,232 C340,268 322,298 298,308 C286,308 278,300 280,290 Z", "url(#hm-skin-chad)", P.ink, 2.2),
    pathEl("M298,266 L332,226 L352,238 L318,286 Z", "url(#hm-gold)", P.ink, 2.0),
    pathEl("M306,264 L332,234 L344,242 L318,274 Z", "url(#hm-obsidian)", P.goldPale, 1.2),
    pathEl(
      "M326,222 C322,210 320,198 326,194 C330,196 332,206 334,212 C336,200 340,190 345,190 C349,192 347,204 344,212 C350,200 358,194 362,198 C364,204 358,214 352,224 C358,220 364,218 366,223 C366,228 356,236 344,238 C336,238 330,232 326,222 Z",
      "url(#hm-skin-chad)",
      P.ink,
      1.9
    ),
    strokeEl("M288,198 C310,222 318,254 312,286 M348,234 C338,264 322,290 304,302", P.goldPale, 2.0, { opacity: 0.9 }),
    strokeEl("M326,196 C334,206 348,210 362,200", P.crimsonHot, 1.6, { opacity: 0.88 }),
  ]);

  const icoGroup = svgEl("g", { class: "chad-ico", transform: "translate(346 148)" });
  const icoAura = svgEl("circle", { cx: 0, cy: 0, r: 50, fill: "url(#hm-ico-core)", opacity: 0.9 });
  const icoBackPolys = [];
  const icoFrontPolys = [];
  for (let i = 0; i < ICO_FACES.length; i += 1) {
    icoBackPolys.push(
      svgEl("polygon", {
        points: "0,0 0,0 0,0",
        fill: P.oxblood,
        stroke: P.crimson,
        "stroke-width": 1.0,
        "stroke-linejoin": "round",
        opacity: 0,
      })
    );
    icoFrontPolys.push(
      svgEl("polygon", {
        points: "0,0 0,0 0,0",
        fill: P.onyx,
        stroke: P.gold,
        "stroke-width": 1.5,
        "stroke-linejoin": "round",
        opacity: 0,
      })
    );
  }
  const icoCore = svgEl("g", { class: "chad-ico-core" }, [
    svgEl("circle", { cx: 0, cy: 0, r: 12, fill: P.crimsonHot, opacity: 0.88 }),
    pathEl("M0,-11 C6,-11 8,-4 8,2 C8,9 5,13 0,13 C-5,13 -8,9 -8,2 C-8,-4 -6,-11 0,-11 Z", P.ink, P.goldPale, 1.3),
    strokeEl("M-8,0 L-16,-7 L-14,5 L-8,5 M8,0 L16,-7 L14,5 L8,5 M0,-11 L0,13", P.goldPale, 1.2),
    svgEl("circle", { cx: 0, cy: 2, r: 2.6, fill: P.crimsonHot }),
  ]);
  icoGroup.append(icoAura, ...icoBackPolys, icoCore, ...icoFrontPolys);

  const cuirass = svgEl("g", { class: "chad-cuirass" }, [
    pathEl(
      "M100,158 C136,140 246,140 282,160 L254,366 C218,378 166,378 132,366 Z",
      "url(#hm-obsidian)",
      P.ink,
      2.3
    ),
    pathEl("M202,162 L280,164 L254,364 L202,372 C214,316 216,238 202,162 Z", P.ink, null, 0, { opacity: 0.45 }),
    pathEl("M116,198 L184,214 L180,264 L126,248 Z M264,200 L198,214 L202,264 L254,248 Z", "url(#hm-armor-bevel)", P.ink, 1.9),
    pathEl("M124,258 L170,272 L158,346 L136,342 Z M254,258 L208,272 L220,346 L242,342 Z", P.oxblood, P.gold, 1.6),
    strokeEl("M134,292 L164,298 M136,318 L160,322 M242,292 L214,298 M240,318 L218,322", P.ink, 1.7),
    pathEl("M120,148 C154,200 226,200 264,150 L282,174 C240,230 144,230 102,174 Z", "url(#hm-gold)", P.ink, 2.2),
    strokeEl("M126,168 C160,208 222,208 258,170", P.crimson, 5.2),
    strokeEl("M138,182 C168,212 216,212 246,182", P.ink, 1.9),
    pathEl("M52,186 L82,134 L148,144 L132,208 L70,214 Z", "url(#hm-armor-bevel)", P.ink, 2.3),
    pathEl("M64,182 L88,144 L140,152 L126,194 L78,198 Z", "url(#hm-gold)", P.ink, 1.8),
    pathEl("M78,178 L96,154 L130,160 L120,184 L86,186 Z", "url(#hm-crimson)", P.goldPale, 1.3),
    pathEl("M52,186 L82,134 L94,144 L66,186 Z", P.crimsonHot, null, 0, { opacity: 0.55 }),
    strokeEl("M52,186 L82,134 L146,144", P.crimsonHot, 2.4, { opacity: 0.96 }),

    pathEl("M332,188 L302,138 L244,148 L258,206 L316,212 Z", "url(#hm-armor-bevel)", P.ink, 2.3),
    pathEl("M320,182 L296,146 L250,154 L262,194 L308,196 Z", "url(#hm-gold)", P.ink, 1.8),
    pathEl("M306,178 L288,156 L258,162 L266,184 L298,186 Z", "url(#hm-crimson)", P.goldPale, 1.3),
    strokeEl("M332,188 L302,138 L246,148", P.goldPale, 2.2, { opacity: 0.92 }),

    pathEl("M128,348 L256,348 L260,374 L124,374 Z", "url(#hm-gold)", P.ink, 2.2),
    svgEl("polygon", { points: "190,346 206,361 190,376 174,361", fill: "url(#hm-crimson)", stroke: P.goldPale, "stroke-width": 1.6 }),
  ]);

  const crestGlow = svgEl("circle", { cx: 191, cy: 256, r: 64, fill: "url(#hm-crest-bloom)", opacity: 0 });
  const crest = svgEl("g", { class: "chad-crest" }, [
    crestGlow,
    pathEl(
      "M191,210 C206,210 212,226 204,244 C200,252 196,256 191,260 C186,256 182,252 178,244 C170,226 176,210 191,210 Z M191,220 C184,220 182,230 186,242 C188,246 189.5,248 191,250 C192.5,248 194,246 196,242 C200,230 198,220 191,220 Z",
      "url(#hm-gold-v)",
      P.ink,
      1.8,
      { "fill-rule": "evenodd" }
    ),
    pathEl("M164,257 L218,257 L214,268 L168,268 Z M185,264 L197,264 L195,310 L187,310 Z", "url(#hm-gold-v)", P.ink, 1.8),
    svgEl("polygon", { points: "191,224 198,238 191,251 184,238", fill: "url(#hm-crimson)", stroke: P.goldPale, "stroke-width": 1.2 }),
    svgEl("polygon", { points: "191,255 199,262 191,269 183,262", fill: P.crimsonHot, stroke: P.goldPale, "stroke-width": 1.2 }),
  ]);

  const head = svgEl("g", { class: "chad-head" });
  const headSculpt = svgEl("g", {}, [
    pathEl("M168,122 L218,122 L228,166 L160,166 Z", "url(#hm-skin-chad)", P.ink, 2.2),
    pathEl("M192,124 L218,124 L226,164 L200,164 C198,148 196,134 192,124 Z", P.skinDeep, null, 0, { opacity: 0.78 }),
    strokeEl("M174,136 L184,162 M210,134 L204,160", P.ink, 1.7, { opacity: 0.8 }),
    pathEl(
      "M152,60 C154,30 222,30 232,62 L232,102 L216,130 L186,142 L162,130 L150,104 Z",
      "url(#hm-skin-chad)",
      P.ink,
      2.3
    ),
    pathEl("M198,64 L230,66 L230,102 L215,129 L188,140 C202,124 206,100 198,64 Z", P.skinDeep, null, 0, { opacity: 0.78 }),
    pathEl("M158,108 L184,116 L186,140 L162,128 Z", P.skinShade, null, 0, { opacity: 0.52 }),
    pathEl("M230,82 C242,82 242,106 228,110 Z", P.skinShade, P.ink, 1.9),
    strokeEl("M174,84 L167,106 L179,110", P.ink, 2.0),
    strokeEl("M166,122 C178,125 190,123 200,117", P.ink, 2.1),
    strokeEl("M156,78 L180,85 M214,78 L188,85", P.ink, 3.0),
    strokeEl("M152,68 L151,104 L163,129 L185,140", P.crimsonHot, 2.3, { opacity: 0.96 }),
    strokeEl("M230,72 L230,102 L216,128", P.gold, 1.8, { opacity: 0.82 }),
    pathEl(
      "M148,78 C142,42 164,16 202,12 C236,10 264,24 276,46 C260,40 248,44 240,52 C254,50 268,58 276,74 C256,66 244,72 234,88 C230,68 214,56 188,56 C168,56 158,66 148,78 Z",
      "url(#hm-hair)",
      P.ink,
      2.2
    ),
    pathEl("M156,42 C172,18 206,8 238,12 C220,18 206,24 194,32 Z", "url(#hm-hair)", P.ink, 1.8),
    strokeEl("M152,50 C162,24 190,12 228,14", P.crimsonHot, 2.2, { opacity: 0.92 }),
    strokeEl("M236,20 C256,28 268,38 274,46 M246,54 C260,58 268,66 274,74", P.gold, 1.7, { opacity: 0.85 }),
    pathEl("M150,64 C176,54 206,54 234,64 L232,75 C206,66 176,66 152,75 Z", "url(#hm-gold)", P.ink, 2.0),
    svgEl("polygon", { points: "184,52 194,65 184,78 174,65", fill: "url(#hm-crimson)", stroke: P.goldPale, "stroke-width": 1.6 }),
    strokeEl("M181,60 L184,56 L187,60", P.goldPale, 1.1),
  ]);

  const eyes = svgEl("g", { class: "chad-eyes" }, [
    svgEl("ellipse", { cx: 168, cy: 92, rx: 16, ry: 11, fill: "url(#hm-eye-flare)" }),
    svgEl("ellipse", { cx: 199, cy: 92, rx: 16, ry: 11, fill: "url(#hm-eye-flare)" }),
    svgEl("polygon", { points: "156,89 169,87 179,93 167,95", fill: P.crimsonHot, stroke: P.ink, "stroke-width": 1.4 }),
    svgEl("polygon", { points: "212,89 199,87 189,93 201,95", fill: P.crimsonHot, stroke: P.ink, "stroke-width": 1.4 }),
    strokeEl("M162,90.5 L174,92 M206,90.5 L194,92", P.goldPale, 1.6),
  ]);

  head.append(headSculpt, eyes);
  torso.append(leftArm, rightArm, cuirass, crest, head, icoGroup);
  root.append(cape, legs, torso);

  return {
    root,
    cape,
    capeOuter,
    capeLining,
    capeFoldL,
    capeFoldR,
    capeGoldTrim,
    capeRimL,
    capeRimR,
    torso,
    head,
    crestGlow,
    eyes,
    icoGroup,
    icoAura,
    icoBackPolys,
    icoFrontPolys,
    icoCore,
  };
}

function createDeveloperRig() {
  const widthPct = DEV.heightY * (400 / 640) * (ART.height / ART.width);
  const svg = svgEl("svg", {
    class: "rig-layer rig-dev",
    viewBox: "0 0 400 640",
    "aria-hidden": "true",
  });
  svg.style.left = `${DEV.cx}%`;
  svg.style.top = `${DEV.feetY}%`;
  svg.style.width = `${widthPct.toFixed(4)}%`;
  svg.style.height = `${DEV.heightY}%`;
  svg.style.transform = "translate3d(-50%, -100%, 0)";

  const defs = buildDevDefs();
  const floorShadow = svgEl("ellipse", {
    cx: 196,
    cy: 634,
    rx: 132,
    ry: 16,
    fill: "url(#hm-floor-shadow)",
  });
  const morphAura = svgEl("ellipse", {
    cx: 196,
    cy: 332,
    rx: 170,
    ry: 248,
    fill: "url(#hm-aura-morph)",
    opacity: 0,
  });

  const weak = drawWeakDeveloper();
  const shards = drawMorphShards();
  const chad = drawChadDeveloper();

  svg.append(defs, floorShadow, morphAura, weak.root, chad.root, shards.hoodGroup, shards.glassGroup);
  return { svg, morphAura, weak, shards, chad };
}

function createStaffHalo() {
  const radiusW = 7.2;
  const widthPct = radiusW * 2;
  const heightPct = widthPct * (ART.width / ART.height);
  const svg = svgEl("svg", {
    class: "rig-layer rig-halo",
    viewBox: "0 0 200 200",
    "aria-hidden": "true",
  });
  svg.style.left = `${ART.ankhLoop.x}%`;
  svg.style.top = `${ART.ankhLoop.y}%`;
  svg.style.width = `${widthPct.toFixed(3)}%`;
  svg.style.height = `${heightPct.toFixed(3)}%`;
  svg.style.transform = "translate3d(-50%, -50%, 0)";
  svg.style.opacity = "0";

  const defs = svgEl("defs", {}, [
    gradEl("radialGradient", { id: "hm-staff-halo-grad", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.88],
      ["22%", P.gold, 0.66],
      ["50%", P.crimsonHot, 0.44],
      ["76%", P.crimson, 0.18],
      ["100%", P.crimson, 0],
    ]),
    gradEl("radialGradient", { id: "hm-staff-core-grad", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.92],
      ["42%", P.crimsonHot, 0.5],
      ["100%", P.crimson, 0],
    ]),
  ]);

  const outerBloom = svgEl("circle", { cx: 100, cy: 100, r: 98, fill: "url(#hm-staff-halo-grad)" });
  const innerBloom = svgEl("circle", { cx: 100, cy: 100, r: 50, fill: "url(#hm-staff-core-grad)" });
  const corona = svgEl("circle", {
    cx: 100,
    cy: 100,
    r: 64,
    fill: "none",
    stroke: P.goldPale,
    "stroke-width": 1.4,
    "stroke-dasharray": "7 11",
    opacity: 0.56,
  });

  svg.append(defs, outerBloom, innerBloom, corona);
  return { svg, corona, lastAlpha: -1 };
}

function createBloodAnkhSeal() {
  // Core ankh matches SEAL.r (3.2% of frame height); total glow stays within ~5% of frame height.
  const glowRadiusH = Math.min(5.0, SEAL.r * 1.56);
  const heightPct = glowRadiusH * 2;
  const widthPct = heightPct * (ART.height / ART.width);

  const svg = svgEl("svg", {
    class: "rig-layer rig-seal",
    viewBox: "0 0 200 200",
    "aria-hidden": "true",
  });
  svg.style.left = `${SEAL.x}%`;
  svg.style.top = `${SEAL.y}%`;
  svg.style.width = `${widthPct.toFixed(4)}%`;
  svg.style.height = `${heightPct.toFixed(4)}%`;
  svg.style.transform = "translate3d(-50%, -50%, 0) scale(0.2)";
  svg.style.opacity = "0";

  const defs = svgEl("defs", {}, [
    gradEl("radialGradient", { id: "hm-seal-bloom", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.goldPale, 0.9],
      ["26%", P.crimsonHot, 0.66],
      ["58%", P.crimson, 0.3],
      ["82%", P.gold, 0.12],
      ["100%", P.crimson, 0],
    ]),
    gradEl("linearGradient", { id: "hm-seal-gold", x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, [
      ["0%", P.goldPale],
      ["48%", P.gold],
      ["100%", P.bronze],
    ]),
    gradEl("linearGradient", { id: "hm-seal-gem", x1: "18%", y1: "0%", x2: "82%", y2: "100%" }, [
      ["0%", P.goldPale],
      ["24%", P.crimsonHot],
      ["64%", P.crimson],
      ["100%", P.oxblood],
    ]),
  ]);

  const bloom = svgEl("circle", { cx: 100, cy: 100, r: 96, fill: "url(#hm-seal-bloom)" });

  const ringOuter = svgEl("g", { class: "seal-ring-outer" }, [
    svgEl("circle", {
      cx: 100,
      cy: 100,
      r: 84,
      fill: "none",
      stroke: P.gold,
      "stroke-width": 2.0,
      "stroke-dasharray": "18 7 4 7",
      opacity: 0.92,
    }),
    svgEl("circle", {
      cx: 100,
      cy: 100,
      r: 77,
      fill: "none",
      stroke: P.crimsonHot,
      "stroke-width": 1.1,
      "stroke-dasharray": "3 9",
      opacity: 0.8,
    }),
  ]);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    const x1 = 100 + Math.cos(a) * 77;
    const y1 = 100 + Math.sin(a) * 77;
    const x2 = 100 + Math.cos(a) * 89;
    const y2 = 100 + Math.sin(a) * 89;
    ringOuter.appendChild(
      svgEl("line", {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: P.goldPale,
        "stroke-width": 1.8,
      })
    );
  }

  const ringInner = svgEl("g", { class: "seal-ring-inner" }, [
    svgEl("circle", {
      cx: 100,
      cy: 100,
      r: 65,
      fill: "none",
      stroke: P.goldPale,
      "stroke-width": 1.5,
      "stroke-dasharray": "10 6 2 6",
      opacity: 0.88,
    }),
    svgEl("circle", {
      cx: 100,
      cy: 100,
      r: 58,
      fill: "none",
      stroke: P.crimsonHot,
      "stroke-width": 1.2,
      opacity: 0.72,
    }),
  ]);

  const ankh = svgEl("g", { class: "seal-ankh" }, [
    pathEl(
      "M100,32 C124,32 130,56 124,80 C120,96 111,108 100,117 C89,108 80,96 76,80 C70,56 76,32 100,32 Z M100,48 C87,48 85,65 89,80 C92,90 96,98 100,104 C104,98 108,90 111,80 C115,65 113,48 100,48 Z",
      "url(#hm-seal-gold)",
      P.ink,
      3.0,
      { "fill-rule": "evenodd" }
    ),
    pathEl("M60,108 L140,108 L133,125 L67,125 Z", "url(#hm-seal-gold)", P.ink, 3.0),
    pathEl("M90,118 L110,118 L107,170 L93,170 Z", "url(#hm-seal-gold)", P.ink, 3.0),
    svgEl("polygon", {
      points: "100,54 111,76 100,99 89,76",
      fill: "url(#hm-seal-gem)",
      stroke: P.goldPale,
      "stroke-width": 1.8,
      "stroke-linejoin": "round",
    }),
    svgEl("polygon", { points: "100,61 106,76 100,90 94,76", fill: P.crimsonHot, opacity: 0.78 }),
    svgEl("polygon", { points: "100,57 104,69 100,74 96,69", fill: P.goldPale, opacity: 0.75 }),
    svgEl("polygon", {
      points: "100,107 110,116 100,126 90,116",
      fill: "url(#hm-seal-gem)",
      stroke: P.goldPale,
      "stroke-width": 1.6,
    }),
    strokeEl("M100,128 L100,160", P.crimsonHot, 2.6),
  ]);

  svg.append(defs, bloom, ringOuter, ringInner, ankh);
  return { svg, ringOuter, ringInner, lastHidden: true };
}

function createDaisRuneCircle() {
  const diamW = RUNE_CIRCLE.rx * 2;
  const wrap = htmlEl("div", "rig-layer rig-dais");
  wrap.style.left = `${RUNE_CIRCLE.cx}%`;
  wrap.style.top = `${RUNE_CIRCLE.cy}%`;
  wrap.style.width = `${diamW}%`;
  wrap.style.aspectRatio = "1 / 1";
  wrap.style.transform = "translate3d(-50%, -50%, 0) scaleY(0.46) perspective(600px) rotateX(68deg)";
  wrap.style.opacity = "0";

  const svg = svgEl("svg", {
    class: "rig-dais-spin",
    viewBox: "0 0 500 500",
    "aria-hidden": "true",
  });

  const defs = svgEl("defs", {}, [
    gradEl("radialGradient", { id: "hm-dais-glow", cx: "50%", cy: "50%", r: "50%" }, [
      ["0%", P.crimson, 0.28],
      ["52%", P.oxblood, 0.16],
      ["82%", P.crimsonHot, 0.1],
      ["100%", P.crimson, 0],
    ]),
    svgEl("path", {
      id: "hm-dais-text-ring",
      d: "M 250,48 A 202,202 0 1,1 249.9,48 Z",
    }),
  ]);

  const glow = svgEl("circle", { cx: 250, cy: 250, r: 244, fill: "url(#hm-dais-glow)" });

  const outerRings = svgEl("g", {}, [
    svgEl("circle", { cx: 250, cy: 250, r: 238, fill: "none", stroke: P.gold, "stroke-width": 2.4, opacity: 0.78 }),
    svgEl("circle", {
      cx: 250,
      cy: 250,
      r: 226,
      fill: "none",
      stroke: P.crimsonHot,
      "stroke-width": 1.6,
      "stroke-dasharray": "12 10",
      opacity: 0.66,
    }),
    svgEl("circle", { cx: 250, cy: 250, r: 174, fill: "none", stroke: P.gold, "stroke-width": 1.8, opacity: 0.58 }),
  ]);

  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * TAU;
    const x1 = 250 + Math.cos(a) * 226;
    const y1 = 250 + Math.sin(a) * 226;
    const x2 = 250 + Math.cos(a) * 242;
    const y2 = 250 + Math.sin(a) * 242;
    outerRings.appendChild(
      svgEl("line", {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: i % 2 === 0 ? P.goldPale : P.crimsonHot,
        "stroke-width": i % 2 === 0 ? 2.4 : 1.5,
        opacity: 0.8,
      })
    );
  }

  const innerCrimsonRing = svgEl("g", { class: "dais-inner-ring" }, [
    svgEl("circle", { cx: 250, cy: 250, r: 150, fill: "none", stroke: P.crimsonHot, "stroke-width": 3.8, opacity: 0.78 }),
    svgEl("circle", { cx: 250, cy: 250, r: 144, fill: "none", stroke: P.crimson, "stroke-width": 8.0, opacity: 0.32 }),
    svgEl("polygon", {
      points: "250,104 353,147 396,250 353,353 250,396 147,353 104,250 147,147",
      fill: "none",
      stroke: P.crimsonHot,
      "stroke-width": 1.4,
      opacity: 0.42,
    }),
  ]);

  const inscription =
    "fn ascend() -> Chad needs { Haemotep, AI }  ✦  provide { Blood.ZeroGC }  ✦  race { blood.check(), ai.ship() }  ✦  @derive  ✦  verify  ✦  ";

  const textPath = svgEl("textPath", {
    href: "#hm-dais-text-ring",
    startOffset: "0%",
    textLength: "1264",
    lengthAdjust: "spacing",
  });
  textPath.textContent = inscription + inscription;

  const runeText = svgEl(
    "text",
    {
      fill: P.goldPale,
      stroke: P.crimson,
      "stroke-width": 3.8,
      "paint-order": "stroke",
      "font-family": 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
      "font-size": "15.2",
      "font-weight": "700",
      "letter-spacing": "0.6",
    },
    [textPath]
  );

  svg.append(defs, glow, outerRings, innerCrimsonRing, runeText);
  wrap.appendChild(svg);
  return { wrap, svg, innerCrimsonRing, lastHidden: true };
}

const RUNE_LANES = Object.freeze([
  { x: 59.5, y: 39.2 },
  { x: 61.5, y: 43.4 },
  { x: 59.8, y: 47.6 },
  { x: 61.8, y: 51.8 },
  { x: 59.6, y: 56.0 },
  { x: 60.8, y: 60.2 },
  { x: 60.4, y: 64.4 },
  { x: 60.8, y: 68.6 },
  { x: 59.4, y: 72.8 },
]);

function createErrorRunes() {
  // Dedicated non-overlapping lanes from the 9-lane grid (>= 4.2% vertical spacing).
  const laneIndices = [0, 7, 6, 5, 4, 3, 1];
  const starts = [-0.1, -1.25, -2.15, -0.7, -2.95, -1.75, -3.6];
  const periods = [3.6, 3.85, 3.5, 4.1, 3.7, 4.25, 3.95];
  return RUNE_TEXTS.map((text, i) => {
    const el = htmlEl("span", "rig-layer rig-rune", text);
    el.style.opacity = "0";
    const lane = RUNE_LANES[laneIndices[i]];
    const spec = {
      start: starts[i],
      period: periods[i],
      xBase: lane.x,
      yBase: lane.y,
      rise: 1.6 + (i % 3) * 0.2,
      swayAmp: 0.4,
      swayPhase: i * 1.23,
      burnStart: 15.5 + (i % 4) * 0.08,
      staticX: lane.x,
      staticY: lane.y,
    };
    return { el, spec, lastColor: P.cyanPale };
  });
}

function createScarabSigil() {
  return svgEl("svg", { class: "rig-node-scarab", viewBox: "0 0 64 64", "aria-hidden": "true" }, [
    pathEl("M32,12 C40,12 45,22 45,34 C45,46 39,54 32,54 C25,54 19,46 19,34 C19,22 24,12 32,12 Z", P.onyx, P.gold, 2.4),
    strokeEl("M19,26 L6,18 L10,34 L19,36 M45,26 L58,18 L54,34 L45,36 M32,12 L32,54 M21,30 L43,30", P.goldPale, 1.9),
    strokeEl("M12,24 L16,28 M52,24 L48,28 M25,42 L15,48 M39,42 L49,48", P.crimsonHot, 1.4),
    svgEl("circle", { cx: 28, cy: 20, r: 2.3, fill: P.crimsonHot }),
    svgEl("circle", { cx: 36, cy: 20, r: 2.3, fill: P.crimsonHot }),
    svgEl("circle", { cx: 32, cy: 36, r: 3.3, fill: P.crimsonHot, stroke: P.goldPale, "stroke-width": 1.3 }),
  ]);
}

function createOrbitNodes() {
  return NODE_DEFS.map((def, i) => {
    const cls = def.kind === "scarab" ? "rig-layer rig-node rig-node--scarab" : "rig-layer rig-node";
    const wrap = htmlEl("div", cls);
    wrap.style.opacity = "0";
    const gradId = `hm-orb-gem-${i}`;
    const gem = svgEl(
      "svg",
      {
        class: "rig-node-gem",
        viewBox: "0 0 100 100",
        preserveAspectRatio: "none",
        "aria-hidden": "true",
      },
      [
        svgEl("defs", {}, [
          gradEl("linearGradient", { id: gradId, x1: "12%", y1: "0%", x2: "88%", y2: "100%" }, [
            ["0%", "#160306"],
            ["44%", "#6e0610"],
            ["78%", "#c91224"],
            ["100%", "#1c0408"],
          ]),
        ]),
        svgEl("polygon", {
          points: "50,3 97,50 50,97 3,50",
          fill: `url(#${gradId})`,
          stroke: P.goldPale,
          "stroke-width": 2.2,
          "stroke-linejoin": "round",
          "vector-effect": "non-scaling-stroke",
        }),
        svgEl("polygon", {
          points: "50,15 85,50 50,85 15,50",
          fill: "none",
          stroke: P.crimsonHot,
          "stroke-width": 1.1,
          opacity: 0.9,
          "vector-effect": "non-scaling-stroke",
        }),
        svgEl("polygon", { points: "50,6 64,22 50,28 36,22", fill: P.goldPale, opacity: 0.28 }),
      ]
    );
    wrap.appendChild(gem);
    wrap.appendChild(def.kind === "scarab" ? createScarabSigil() : htmlEl("span", "rig-node-label", def.label));
    return {
      el: wrap,
      phase: (i + 0.5) / NODE_DEFS.length,
      lastZ: 6,
    };
  });
}

function updateCapeWaves(chad, clock, unfurl, reduced) {
  const phase = reduced ? 0 : clock * 2.4;
  const amp = lerp(6, 22, unfurl);

  // Sweeping asymmetric dark-fantasy mantle billowing wide to left & right.
  let outerD = "M106,158 ";
  let rimLD = "M106,158 ";
  let foldLD = "M114,170 ";
  for (let i = 1; i <= CAPE_SAMPLES; i += 1) {
    const s = i / CAPE_SAMPLES;
    const wave = Math.sin(s * 6.4 - phase) * amp * s + Math.sin(s * 12.2 - phase * 1.45) * 5.5 * s;
    const x = lerp(106, -12, s * 0.92) - Math.pow(s, 1.32) * 32 + wave;
    const y = lerp(158, 594, s);
    const pt = `L${x.toFixed(1)},${y.toFixed(1)} `;
    outerD += pt;
    rimLD += pt;
    if (i % 2 === 0) foldLD += `L${(x + 28 * s).toFixed(1)},${(y - 6).toFixed(1)} `;
  }

  for (let i = 1; i <= 12; i += 1) {
    const u = i / 12;
    const x = lerp(-44, 424, u);
    const hemWave = Math.sin(u * 10.2 - phase * 1.3) * 16 * unfurl + Math.cos(u * 5.4 - phase * 0.75) * 9;
    const y = 596 + hemWave - Math.sin(u * Math.PI) * 26;
    outerD += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }

  let rimRD = "M278,158 ";
  const rightPts = [];
  for (let i = 1; i <= CAPE_SAMPLES; i += 1) {
    const s = i / CAPE_SAMPLES;
    const wave = Math.sin(s * 5.8 - phase + 1.15) * (amp * 0.92) * s + Math.cos(s * 11.2 - phase * 1.35) * 4.8 * s;
    const x = lerp(278, 392, s * 0.92) + Math.pow(s, 1.32) * 28 + wave;
    const y = lerp(158, 592, s);
    rightPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    rimRD += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }
  for (let i = rightPts.length - 1; i >= 0; i -= 1) {
    outerD += `L${rightPts[i]} `;
  }
  outerD += "Z";

  foldLD += `L${(132 + Math.sin(-phase + 0.6) * 14).toFixed(1)},564 L164,174 Z`;
  const foldShiftR = Math.cos(-phase + 1.2) * 14 * unfurl;
  const foldRD = `M226,174 L272,174 Q${(320 + foldShiftR).toFixed(1)},374 ${(366 + foldShiftR * 1.3).toFixed(1)},570 L${(262 + foldShiftR).toFixed(1)},558 Q${(248 + foldShiftR * 0.6).toFixed(1)},370 226,174 Z`;

  let liningD = "M124,168 ";
  for (let i = 1; i <= 16; i += 1) {
    const s = i / 16;
    const wave = Math.sin(s * 6.2 - phase + 0.5) * (amp * 0.82) * s;
    const x = lerp(124, 16, s) + wave;
    const y = lerp(168, 568, s);
    liningD += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }
  let trimD = "";
  for (let i = 0; i <= 14; i += 1) {
    const u = i / 14;
    const x = lerp(16, 372, u);
    const y = 568 + Math.sin(u * 9.0 - phase * 1.2 + 0.55) * 13 * unfurl - Math.sin(u * Math.PI) * 18;
    const cmd = i === 0 ? "M" : "L";
    trimD += `${cmd}${x.toFixed(1)},${y.toFixed(1)} `;
    if (i > 0) liningD += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }
  for (let i = 15; i >= 0; i -= 1) {
    const s = i / 16;
    const wave = Math.sin(s * 5.6 - phase + 1.65) * (amp * 0.8) * s;
    const x = lerp(266, 372, s) + wave;
    const y = lerp(168, 566, s);
    liningD += `L${x.toFixed(1)},${y.toFixed(1)} `;
  }
  liningD += "Z";

  chad.capeOuter.setAttribute("d", outerD);
  chad.capeLining.setAttribute("d", liningD);
  chad.capeFoldL.setAttribute("d", foldLD);
  chad.capeFoldR.setAttribute("d", foldRD);
  chad.capeGoldTrim.setAttribute("d", trimD);
  chad.capeRimL.setAttribute("d", rimLD);
  chad.capeRimR.setAttribute("d", rimRD);
}

const icoProjected = Array.from({ length: ICO_VERTS.length }, () => [0, 0, 0]);
const icoSortList = Array.from({ length: ICO_FACES.length }, (_, idx) => ({
  idx,
  z: 0,
  nz: 0,
  light: 0,
}));

function updateIcosahedron(chad, clock, bodyM, reduced) {
  if (bodyM <= 0.01) return;

  const ay = 0.48 + (reduced ? 0 : clock * 0.72);
  const ax = 0.42 + (reduced ? 0 : clock * 0.34);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const rad = 38;

  for (let i = 0; i < ICO_VERTS.length; i += 1) {
    const [vx, vy, vz] = ICO_VERTS[i];
    const x1 = vx * cosY + vz * sinY;
    const z1 = -vx * sinY + vz * cosY;
    const y2 = vy * cosX - z1 * sinX;
    const z2 = vy * sinX + z1 * cosX;
    const persp = 3.2 / (3.2 - z2 * 0.65);
    icoProjected[i][0] = x1 * rad * persp;
    icoProjected[i][1] = y2 * rad * persp;
    icoProjected[i][2] = z2;
  }

  for (let i = 0; i < ICO_FACES.length; i += 1) {
    const [a, b, c] = ICO_FACES[i];
    const pa = icoProjected[a];
    const pb = icoProjected[b];
    const pc = icoProjected[c];
    const ux = pb[0] - pa[0];
    const uy = pb[1] - pa[1];
    const uz = pb[2] - pa[2];
    const wx = pc[0] - pa[0];
    const wy = pc[1] - pa[1];
    const wz = pc[2] - pa[2];
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz) || 1;
    const slot = icoSortList[i];
    slot.idx = i;
    slot.z = (pa[2] + pb[2] + pc[2]) / 3;
    slot.nz = nz / len;
    slot.light = (-0.52 * nx - 0.58 * ny + 0.62 * nz) / len;
  }

  icoSortList.sort((a, b) => a.z - b.z);

  let backIdx = 0;
  let frontIdx = 0;
  for (let i = 0; i < icoSortList.length; i += 1) {
    const f = icoSortList[i];
    const [a, b, c] = ICO_FACES[f.idx];
    const pa = icoProjected[a];
    const pb = icoProjected[b];
    const pc = icoProjected[c];
    const pts = `${pa[0].toFixed(1)},${pa[1].toFixed(1)} ${pb[0].toFixed(1)},${pb[1].toFixed(1)} ${pc[0].toFixed(1)},${pc[1].toFixed(1)}`;
    if (f.nz <= 0) {
      const poly = chad.icoBackPolys[backIdx++];
      poly.setAttribute("points", pts);
      poly.setAttribute("opacity", "0.24");
    } else {
      const poly = chad.icoFrontPolys[frontIdx++];
      poly.setAttribute("points", pts);
      const lit = clamp(f.light, 0, 1);
      const fill = lit > 0.68 ? "#590915" : lit > 0.36 ? "#220b12" : "#0e060a";
      const edge = lit > 0.52 ? P.goldPale : P.crimsonHot;
      poly.setAttribute("fill", fill);
      poly.setAttribute("stroke", edge);
      poly.setAttribute("opacity", (0.7 + lit * 0.24).toFixed(2));
    }
  }
  while (backIdx < chad.icoBackPolys.length) chad.icoBackPolys[backIdx++].setAttribute("opacity", "0");
  while (frontIdx < chad.icoFrontPolys.length) chad.icoFrontPolys[frontIdx++].setAttribute("opacity", "0");

  const hoverY = reduced ? 0 : Math.sin(clock * TAU * 0.35) * 3.2;
  chad.icoGroup.setAttribute("transform", `translate(346 ${(148 + hoverY).toFixed(2)})`);
  const pulse = reduced ? 0.88 : 0.8 + 0.14 * Math.sin(clock * TAU * 0.28);
  chad.icoAura.setAttribute("opacity", pulse.toFixed(3));
}

function updateDeveloper(dev, state) {
  const { t, clock, reduced } = state;
  const { weak, chad, shards, morphAura } = dev;

  const m = smoothstep(15.5, reduced ? 16.1 : 18.6, t);
  const mEase = m * m * (3 - 2 * m);

  const act1Weight = 1 - smoothstep(4.5, 5.2, t);
  const act3Weight = smoothstep(8.8, 9.6, t) * (1 - smoothstep(15.2, 16.2, t));
  const act5Weight = smoothstep(20.6, 21.4, t);

  const swayX = reduced ? 0 : Math.sin(t * TAU * 0.36) * 1.4 * act1Weight;
  const trembleX = reduced ? 0 : Math.sin(t * TAU * 2.1) * 1.2 * act3Weight;
  const trembleY = reduced ? 0 : Math.cos(t * TAU * 1.7) * 0.8 * act3Weight;

  const straighten3 = smoothstep(12.0, 15.5, t) * 0.32;
  const posture = clamp(straighten3 + (1 - straighten3) * mEase, 0, 1);
  const spineRot = lerp(4.5, -9.0, posture);
  const spineScaleX = lerp(1.0, 1.15, mEase);
  const spineShiftX = lerp(4, -4, posture) + swayX + trembleX;
  const spineShiftY = lerp(8, -28, posture) + trembleY;

  weak.spine.setAttribute(
    "transform",
    `translate(${(186 + spineShiftX).toFixed(2)} ${(442 + spineShiftY).toFixed(2)}) rotate(${spineRot.toFixed(2)}) scale(${spineScaleX.toFixed(3)} 1) translate(-186 -442)`
  );

  const lookUp = smoothstep(4.8, 7.2, t);
  const headRot = lerp(5.0, -7.5, lookUp) - mEase * 10.0;
  const headLiftY = lerp(4, -6, lookUp) - mEase * 24.0;
  weak.head.setAttribute(
    "transform",
    `translate(0 ${headLiftY.toFixed(2)}) rotate(${headRot.toFixed(2)} 212 222)`
  );

  const lapActive = reduced ? 0 : (1 - m) * (1 - smoothstep(15.3, 16.0, t));
  const lx = Math.sin(t * TAU * 1.8) * 1.2 * lapActive;
  const ly = Math.cos(t * TAU * 1.25) * 0.9 * lapActive;
  weak.laptop.setAttribute("transform", `translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);

  const wireShift = reduced ? 0 : Math.sin(t * TAU * 0.45) * 2.6 * (1 - m);
  weak.wires.setAttribute("transform", `translate(${wireShift.toFixed(2)} ${(-wireShift * 0.6).toFixed(2)})`);

  for (const { el, spec } of weak.sparks) {
    if (reduced || m > 0.45) {
      el.setAttribute("opacity", "0");
    } else {
      const u = fract(t / spec.period + spec.phase);
      const sx = spec.x + Math.sin(u * TAU + spec.phase * 6) * spec.dx * 0.35 + u * spec.dx;
      const sy = spec.y - u * spec.rise;
      const alpha = smoothstep(0, 0.16, u) * (1 - smoothstep(0.7, 1.0, u)) * (1 - m * 2.2) * 0.82;
      el.setAttribute("transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${spec.s})`);
      el.setAttribute("opacity", clamp(alpha, 0, 1).toFixed(3));
    }
  }

  weak.glassCrimson.setAttribute("opacity", smoothstep(5.0, 7.6, t).toFixed(3));

  const glassAlpha = reduced ? 1 - smoothstep(16.1, 16.7, t) : t < 16.4 ? 1 : 0;
  weak.glasses.setAttribute("opacity", glassAlpha.toFixed(3));

  // Deterministic glasses shatter into golden shards from t = 16.4.
  const dtGlass = t - 16.4;
  for (const { el, spec } of shards.glassItems) {
    if (reduced || dtGlass <= 0 || dtGlass > 1.55) {
      el.setAttribute("opacity", "0");
    } else {
      const gx = spec.x + spec.vx * dtGlass;
      const gy = spec.y + spec.vy * dtGlass + 195 * dtGlass * dtGlass;
      const rot = spec.rot * dtGlass;
      const alpha = smoothstep(0, 0.05, dtGlass) * (1 - smoothstep(0.65, 1.45, dtGlass));
      el.setAttribute("transform", `translate(${gx.toFixed(1)} ${gy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${spec.s})`);
      el.setAttribute("opacity", alpha.toFixed(3));
    }
  }

  // Hood splits open with cloth & crimson-gold fragments during m in [0.3, 0.8].
  const splitPeak = reduced ? 0 : smoothstep(0.18, 0.45, m) * (1 - smoothstep(0.68, 0.96, m));
  weak.splitGlow.setAttribute("opacity", splitPeak.toFixed(3));

  const hoodProgress = (m - 0.3) / 0.5;
  for (const { el, spec } of shards.hoodItems) {
    const u = (hoodProgress - spec.delay) / (1 - spec.delay * 0.5);
    if (reduced || u <= 0 || u >= 1.15) {
      el.setAttribute("opacity", "0");
    } else {
      const dtS = u * 1.45;
      const sx = spec.x + spec.vx * dtS;
      const sy = spec.y + spec.vy * dtS + 140 * dtS * dtS;
      const rot = spec.rot * dtS;
      const sc = lerp(1.0, 0.32, clamp(u, 0, 1));
      const alpha = smoothstep(0, 0.14, u) * (1 - smoothstep(0.62, 1.12, u));
      el.setAttribute("transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(2)})`);
      el.setAttribute("opacity", alpha.toFixed(3));
    }
  }

  weak.root.setAttribute("opacity", (1 - m).toFixed(3));
  chad.root.setAttribute("opacity", m.toFixed(3));

  const breathY = reduced ? 0 : Math.sin(clock * TAU * 0.25) * 2.0 * act5Weight;
  const chadScaleX = reduced ? 1 : lerp(0.88, 1.0, mEase);
  const chadScaleY = reduced ? 1 : lerp(0.93, 1.0, mEase);
  const chadLiftY = (reduced ? 0 : lerp(22, 0, mEase)) + breathY;
  chad.torso.setAttribute(
    "transform",
    `translate(192 ${(366 + chadLiftY).toFixed(2)}) scale(${chadScaleX.toFixed(3)} ${chadScaleY.toFixed(3)}) translate(-192 -366)`
  );

  // Layered billowing cape unfurls from shoulders (17.6..19.5; 0.6s fade when reduced).
  const capeUnfurl = smoothstep(17.6, reduced ? 18.2 : 19.5, t);
  chad.cape.setAttribute("opacity", capeUnfurl.toFixed(3));
  if (capeUnfurl > 0.001) {
    const cxScale = reduced ? 1 : lerp(0.28, 1.0, capeUnfurl);
    const cyScale = reduced ? 1 : lerp(0.48, 1.0, capeUnfurl);
    chad.cape.setAttribute(
      "transform",
      `translate(192 162) scale(${cxScale.toFixed(3)} ${cyScale.toFixed(3)}) translate(-192 -162)`
    );
    updateCapeWaves(chad, clock, capeUnfurl, reduced);
  }

  // Chest ankh crest ignition (17.8..18.6) and slow eye glow pulse (0.2 Hz, never flashing).
  const crestIgnite = smoothstep(17.8, reduced ? 18.4 : 18.6, t);
  const crestPulse = reduced ? 0.92 : 0.84 + 0.12 * Math.sin(clock * TAU * 0.22);
  chad.crestGlow.setAttribute("opacity", (crestIgnite * crestPulse).toFixed(3));

  const eyePulse = reduced ? 0.95 : 0.85 + 0.15 * Math.sin(clock * TAU * 0.2);
  chad.eyes.setAttribute("opacity", (smoothstep(16.0, reduced ? 16.6 : 18.0, t) * eyePulse).toFixed(3));

  updateIcosahedron(chad, clock, m, reduced);

  const aura3 = act3Weight * (reduced ? 0.26 : 0.22 + 0.1 * Math.sin(t * TAU * 0.5));
  const aura4 = smoothstep(15.5, 17.5, t) * (1 - smoothstep(19.0, 21.0, t)) * 0.68;
  const aura5 = act5Weight * (reduced ? 0.36 : 0.3 + 0.08 * Math.sin(clock * TAU * 0.2));
  morphAura.setAttribute("opacity", clamp(Math.max(aura3, aura4, aura5), 0, 0.78).toFixed(3));
}

function updateStaffHalo(halo, state) {
  const { t, reduced } = state;
  if (t < 8.8) {
    if (halo.lastAlpha !== 0) {
      halo.svg.style.opacity = "0";
      halo.lastAlpha = 0;
    }
    return;
  }
  const ignite = smoothstep(8.8, reduced ? 9.4 : 10.2, t);
  const pulse = reduced ? 0.88 : 0.85 + 0.1 * Math.sin((t - 8.8) * TAU * 0.5);
  const alpha = ignite * pulse;
  halo.svg.style.opacity = alpha.toFixed(3);
  halo.lastAlpha = alpha;
  if (!reduced) {
    const rot = ((t - 8.8) * 14) % 360;
    halo.corona.setAttribute("transform", `rotate(${rot.toFixed(1)} 100 100)`);
  }
}

function updateSeal(seal, state) {
  const { t, clock, reduced } = state;
  if (t < 9.6) {
    if (!seal.lastHidden) {
      seal.svg.style.opacity = "0";
      seal.lastHidden = true;
    }
    return;
  }
  seal.lastHidden = false;

  const reveal = smoothstep(9.6, reduced ? 10.2 : 11.0, t);
  const act4Boost = smoothstep(15.2, 16.0, t);
  const act5Dim = smoothstep(20.6, 21.6, t);
  const baseOpacity = lerp(lerp(0.95, 1.0, act4Boost), 0.7, act5Dim);
  const alpha = reveal * baseOpacity;
  const sc = reduced ? 1.0 : lerp(0.2, 1.0, reveal) * lerp(1.0, 1.05, act4Boost * (1 - act5Dim));

  seal.svg.style.opacity = alpha.toFixed(3);
  seal.svg.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(3)})`;

  if (!reduced) {
    const rOut = (clock * 11) % 360;
    const rIn = (-clock * 17) % 360;
    seal.ringOuter.setAttribute("transform", `rotate(${rOut.toFixed(1)} 100 100)`);
    seal.ringInner.setAttribute("transform", `rotate(${rIn.toFixed(1)} 100 100)`);
  }
}

function updateDais(dais, state) {
  const { t, clock, reduced } = state;
  if (t < 8.8) {
    if (!dais.lastHidden) {
      dais.wrap.style.opacity = "0";
      dais.lastHidden = true;
    }
    return;
  }
  dais.lastHidden = false;

  const fadeIn = smoothstep(8.8, reduced ? 9.4 : 10.2, t);
  const act5Ease = smoothstep(19.6, 21.2, t);
  const alpha = fadeIn * lerp(0.94, 0.35, act5Ease);
  dais.wrap.style.opacity = alpha.toFixed(3);

  const angle = reduced ? 0 : (clock * 9.5) % 360;
  dais.svg.style.transform = `rotateZ(${angle.toFixed(2)}deg)`;

  const innerPulse = reduced ? 0.76 : 0.66 + 0.2 * Math.sin(clock * TAU * 0.3);
  dais.innerCrimsonRing.setAttribute("opacity", innerPulse.toFixed(3));
}

function updateErrorRunes(runes, state) {
  const { t, reduced } = state;
  if (t >= 17.5) {
    for (const item of runes) {
      if (item.el.style.opacity !== "0") item.el.style.opacity = "0";
    }
    return;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const fr = frameRect(vw, vh);
  const margin = 10;
  const hudBand = vw <= 720 || vh > vw ? 116 : 84;

  for (const item of runes) {
    const { el, spec } = item;

    if (!el.dataset.halfW && el.offsetWidth > 0) {
      el.dataset.halfW = String(el.offsetWidth * 0.5);
      el.dataset.halfH = String(el.offsetHeight * 0.5);
    }
    const halfW = Number(el.dataset.halfW) || 0;
    const halfH = Number(el.dataset.halfH) || 0;

    let xPct;
    let yPct;
    let alpha;
    let scale = 1.0;
    let nextColor;

    if (reduced) {
      const fadeIn = smoothstep(0.0, 0.6, t);
      const burn = smoothstep(15.5, 16.1, t);
      alpha = fadeIn * (1 - burn) * 0.8;
      nextColor = t >= 15.5 ? P.gold : P.cyanPale;
      xPct = spec.staticX;
      yPct = spec.staticY;
    } else {
      const burnU = clamp((t - spec.burnStart) / 1.2, 0, 1);
      if (burnU >= 1) {
        el.style.opacity = "0";
        continue;
      }

      const cycle = fract((t - spec.start) / spec.period);
      const sway = Math.sin(cycle * TAU + spec.swayPhase) * spec.swayAmp;
      xPct = spec.xBase + sway;
      yPct = spec.yBase - cycle * spec.rise - burnU * 0.8;

      const cycleFade = smoothstep(0, 0.16, cycle) * (1 - smoothstep(0.76, 1.0, cycle));
      const burnFade = 1 - smoothstep(0.42, 1.0, burnU);
      scale = lerp(1.0, 0.24, smoothstep(0.1, 1.0, burnU));
      alpha = cycleFade * burnFade * 0.88;
      nextColor = burnU > 0.55 ? P.goldPale : burnU > 0.01 ? P.gold : P.cyanPale;
    }

    if (item.lastColor !== nextColor) {
      el.style.color = nextColor;
      item.lastColor = nextColor;
    }

    const desiredStageX = fr.x + (xPct / 100) * fr.w;
    const desiredStageY = fr.y + (yPct / 100) * fr.h;
    const clampedStageX = clamp(desiredStageX, margin + halfW, vw - margin - halfW);
    const clampedStageY = clamp(desiredStageY, margin + halfH, vh - hudBand - margin - halfH);
    const localX = clampedStageX - fr.x;
    const localY = clampedStageY - fr.y;

    el.style.opacity = alpha.toFixed(3);
    el.style.transform = `translate3d(${localX.toFixed(2)}px, ${localY.toFixed(2)}px, 0) translate3d(-50%, -50%, 0) scale(${scale.toFixed(3)})`;
  }
}

function updateOrbitNodes(nodes, state) {
  const { t, clock, reduced } = state;
  const ramp = reduced ? smoothstep(20.4, 21.0, t) : smoothstep(21.0, 22.4, t);

  if (ramp <= 0.001) {
    for (const node of nodes) {
      if (node.el.style.opacity !== "0") node.el.style.opacity = "0";
    }
    return;
  }

  const speed = 0.06;
  for (const node of nodes) {
    // Keep every node on the upper semicircle [PI, 2*PI] above Chad's shoulders and chest.
    const u = fract((reduced ? 0 : clock * speed) + node.phase);
    const arc = 0.06 + 0.88 * u;
    const theta = Math.PI + arc * Math.PI;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Seat the diamonds just outside the brightest crest of the additive VFX arc so labels stay crisp.
    const x = ORBIT.cx + cosT * (ORBIT.rx + 0.6);
    const y = Math.min(56, ORBIT.cy + sinT * (ORBIT.ry + 2.8));
    // Map upper arc sinT in [-1, 0] to [0, 1] so far apex nodes stay legible yet smaller/dimmer.
    const depth = clamp(1 + sinT, 0, 1);
    const scale = lerp(0.92, 1.08, depth) * lerp(0.84, 1.0, ramp);
    const edgeFade = smoothstep(0, 0.04, u) * (1 - smoothstep(0.96, 1.0, u));
    const alpha = ramp * edgeFade * lerp(0.9, 1.0, depth);

    const nextZ = 6;
    if (node.lastZ !== nextZ) {
      node.el.style.zIndex = String(nextZ);
      node.lastZ = nextZ;
    }

    node.el.style.opacity = alpha.toFixed(3);
    node.el.style.transform = `translate3d(${x.toFixed(2)}cqw, ${y.toFixed(2)}cqh, 0) translate3d(-50%, -50%, 0) scale(${scale.toFixed(3)})`;
  }
}

export function createCharacters(rigEl, options = {}) {
  void options;
  const styleEl = createRigStyles();
  const stage = htmlEl("div", "rig-stage");

  const dais = createDaisRuneCircle();
  const halo = createStaffHalo();
  const seal = createBloodAnkhSeal();
  const dev = createDeveloperRig();
  const runes = createErrorRunes();
  const nodes = createOrbitNodes();

  stage.append(dais.wrap, halo.svg, seal.svg, dev.svg);
  for (const item of runes) stage.appendChild(item.el);
  for (const node of nodes) stage.appendChild(node.el);

  rigEl.append(styleEl, stage);

  function clearRuneCache() {
    for (const item of runes) {
      delete item.el.dataset.halfW;
      delete item.el.dataset.halfH;
    }
  }
  window.addEventListener("resize", clearRuneCache, { passive: true });

  function update(state) {
    if (!state) return;
    updateDeveloper(dev, state);
    updateStaffHalo(halo, state);
    updateSeal(seal, state);
    updateDais(dais, state);
    updateErrorRunes(runes, state);
    updateOrbitNodes(nodes, state);
  }

  function destroy() {
    window.removeEventListener("resize", clearRuneCache);
    stage.remove();
    styleEl.remove();
  }

  return { update, destroy };
}
