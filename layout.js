// Shared stage geometry and timeline constants.
// Art coordinates are percentages (0-100) of the 1920x1080 artwork, measured
// from assets/haemotep.webp. Overlays live inside the .frame element, which is
// the 16:9 "cover" box of the artwork, so these values stay locked on the art
// at every viewport size.

export const ART = Object.freeze({
  width: 1920,
  height: 1080,
  brazierLeft: Object.freeze({ x: 10.7, y: 38.0 }),
  brazierRight: Object.freeze({ x: 89.3, y: 38.0 }),
  brazierLeftInner: Object.freeze({ x: 20.8, y: 44.4 }),
  brazierRightInner: Object.freeze({ x: 79.2, y: 44.4 }),
  eyeLeft: Object.freeze({ x: 47.1, y: 25.0 }),
  eyeRight: Object.freeze({ x: 52.1, y: 25.0 }),
  crownGem: Object.freeze({ x: 49.9, y: 8.8 }),
  scarabLeft: Object.freeze({ x: 17.7, y: 34.3 }),
  scarabRight: Object.freeze({ x: 74.5, y: 22.2 }),
  ankhBox: Object.freeze({ x: 24.1, y: 9.3, w: 10.3, h: 25.0 }),
  ankhLoop: Object.freeze({ x: 29.2, y: 16.7 }),
  staffShaftMid: Object.freeze({ x: 31.3, y: 48.1 }),
  handLeft: Object.freeze({ x: 31.3, y: 50.0 }),
  grimoire: Object.freeze({ x: 55.2, y: 45.4, w: 20.8, h: 25.0 }),
  flowchart: Object.freeze({ x: 68.2, y: 15.7, w: 9.4, h: 22.3 }),
  stepsLeft: Object.freeze({ x: 6.3, y: 72.2, w: 20.8, h: 27.8 }),
  stepsRight: Object.freeze({ x: 72.9, y: 72.2, w: 20.8, h: 27.8 }),
  titleBand: Object.freeze({ x: 32.8, y: 79.6, w: 34.9, h: 14.8 }),
});

// The developer stands on the obsidian ritual dais, centred in the lower
// foreground. Feet sit at feetY; the figure is heightY percent of the frame.
export const DEV = Object.freeze({ cx: 50, feetY: 88, heightY: 42 });

// The obsidian ritual floor begins at DAIS.top (percent of frame height).
export const DAIS = Object.freeze({ top: 66 });

// Glyph circle inscribed on the dais under the developer's feet.
export const RUNE_CIRCLE = Object.freeze({ cx: 50, cy: 89, rx: 17, ry: 4.5 });

// Painted Blood-Ankh: loop top is the tether origin. The painted staff is
// ignited in Act III, and a molten-blood ribbon arcs from its tip to the seal.
export const STAFF = Object.freeze({
  restX: 24.1,
  restY: 9.3,
  restW: 10.3,
  restH: 25.0,
  tip: Object.freeze({ x: 29.5, y: 10.5 }),
  apex: Object.freeze({ x: 41.0, y: 4.5 }),
});

// Radiant Blood-Ankh Seal, hovering in the open sky above the left pillar,
// clear of Haemotep's crown and face.
export const SEAL = Object.freeze({ x: 41.0, y: 4.5, r: 3.2 });

// Molten-blood ribbon: quadratic arc from the painted staff tip to the seal.
export const RIBBON = Object.freeze({
  from: Object.freeze({ x: 29.5, y: 10.5 }),
  ctrl: Object.freeze({ x: 33.0, y: -3.0 }),
  to: Object.freeze({ x: 41.0, y: 4.5 }),
});

// Crimson god-ray column: from the seal down onto the developer's head,
// angled to pass left of Haemotep's face.
export const BEAM = Object.freeze({
  from: Object.freeze({ x: 41.0, y: 5.5 }),
  to: Object.freeze({ x: 50.0, y: 48.0 }),
});

// Blood+AI orbit: a heroic upper halo arcing above the Chad developer's head.
export const ORBIT = Object.freeze({ cx: 50, cy: 53, rx: 17, ry: 9 });

export const ACTS = Object.freeze([
  Object.freeze({ n: 1, start: 0.0, end: 4.8, name: "Clueless in the spaghetti dark" }),
  Object.freeze({ n: 2, start: 4.8, end: 8.8, name: "Haemotep awakens" }),
  Object.freeze({ n: 3, start: 8.8, end: 15.5, name: "The Blood-Ankh rises" }),
  Object.freeze({ n: 4, start: 15.5, end: 21.0, name: "Metamorphosis" }),
  Object.freeze({ n: 5, start: 21.0, end: 24.0, name: "Blood-Pilled Chad" }),
]);

export const STORY_DURATION = 24.0;

export function actForTime(t) {
  for (let i = ACTS.length - 1; i > 0; i -= 1) {
    if (t >= ACTS[i].start) return ACTS[i].n;
  }
  return 1;
}

// Returns the CSS-pixel rect of the artwork frame ("cover" fit of 16:9)
// for a stage of width w and height h. Same rule as the CSS .frame box.
export function frameRect(w, h) {
  const s = Math.max(w / ART.width, h / ART.height);
  const fw = ART.width * s;
  const fh = ART.height * s;
  return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh };
}
