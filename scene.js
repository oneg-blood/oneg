import { createVFX } from "./vfx-gl.js";
import { createCharacters } from "./characters.js";
import { createSoundtrack } from "./audio.js";
import { ACTS, STORY_DURATION, actForTime } from "./layout.js";

const MAX_FRAME_DT = 1 / 20;
const PARALLAX_PX = 6;
const PARALLAX_DEG = 1.6;
const PARALLAX_SMOOTH = 6;
const RECOIL_START = 17.6;
const RECOIL_END = 19.6;
const FINALE_TIME = 21.8;
const EXPECTED_ACT_BUTTONS = ACTS.length;
const IGNORE_BURST_SEL = ".hud, button, a, input, [data-no-burst]";

const CAPTIONS = Object.freeze([
  Object.freeze({ start: 0.0, end: 4.6, text: "ACT I. Haemotep's chosen one is a spineless spaghetti-coder. Laptop hot, spine not." }),
  Object.freeze({ start: 1.6, end: 4.6, text: "any. null. undefined. NaN. node_modules is 2.1 GB. Nobody knows why." }),
  Object.freeze({ start: 4.8, end: 6.8, text: "ACT II. Upon the obsidian throne, Haemotep opens his eyes. They are very red." }),
  Object.freeze({ start: 6.9, end: 8.6, text: "Haemotep: 'Mortal. Your code is spaghetti. Your spine is also spaghetti.'" }),
  Object.freeze({ start: 8.8, end: 9.6, text: "ACT III. The Blood-Ankh rises. Haemotep begins the incantation." }),
  Object.freeze({ start: 9.6, end: 10.8, text: "Haemotep: 'By Blood, by byte, by the grace of the Ankh, unmake the spaghetti.'" }),
  Object.freeze({ start: 10.8, end: 12.8, text: "Haemotep: 'Let the code be provided. Let the garbage collector retire, unpaid.'" }),
  Object.freeze({ start: 12.8, end: 14.8, text: "Haemotep: 'Race the bugs. Verify the heart. Ship the Chad.'" }),
  Object.freeze({ start: 14.8, end: 15.5, text: "The incantation reaches its final line." }),
  Object.freeze({ start: 15.5, end: 17.4, text: "ACT IV. Blood pours from the heavens. The glasses shatter. The spaghetti burns." }),
  Object.freeze({ start: 17.4, end: 19.4, text: "The spine straightens. The hoodie is no more. Sixty seconds of Blood magic later..." }),
  Object.freeze({ start: 19.4, end: 21.0, text: "...a Blood-pilled Chad developer stands, compiling to native code with an AI sidekick." }),
  Object.freeze({ start: 21.0, end: 24.0, text: "ACT V. Behold: Blood + AI. Ship faster. Verify everything. ALL HAIL HAEMOTEP." }),
]);

const TEXT_INPUT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number"]);

function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function currentAct(time) {
  return actForTime(time);
}

function computeRecoilY(time, isReduced) {
  if (isReduced || time < RECOIL_START || time > RECOIL_END) return 0;
  const elapsed = time - RECOIL_START;
  return -10 * Math.exp(-elapsed * 3.2) * Math.sin(elapsed * 9.0);
}

function activeCaptionIndex(time) {
  let chosen = -1;
  let bestStart = -Infinity;
  for (let i = 0; i < CAPTIONS.length; i += 1) {
    const cue = CAPTIONS[i];
    if (cue.start <= time && time < cue.end && cue.start >= bestStart) {
      chosen = i;
      bestStart = cue.start;
    }
  }
  return chosen;
}

function parseInitialState(isReduced) {
  const params = new URLSearchParams(window.location.search);

  const rawT = params.get("t");
  if (rawT !== null && rawT.trim() !== "") {
    const parsedT = Number(rawT);
    if (Number.isFinite(parsedT) && parsedT >= 0 && parsedT <= STORY_DURATION) {
      return { t: parsedT, playing: false };
    }
  }

  const rawAct = params.get("act");
  if (rawAct !== null && /^[1-5]$/.test(rawAct.trim())) {
    const parsedAct = Number(rawAct.trim());
    return { t: ACTS[parsedAct - 1].start, playing: false };
  }

  if (isReduced) {
    return { t: ACTS[4].start, playing: false };
  }

  return { t: 0, playing: true };
}

function isTextInput(target) {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLInputElement) {
    return TEXT_INPUT_TYPES.has(target.type);
  }
  return target instanceof HTMLElement && target.isContentEditable;
}

function isRangeInput(target) {
  return target instanceof HTMLInputElement && target.type === "range";
}

function isSpaceExempt(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest("button, summary, a, select, textarea")) return true;
  if (target instanceof HTMLInputElement && target.type !== "range") return true;
  return target instanceof HTMLElement && target.isContentEditable;
}

function isSingleKeyExempt(target) {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    return true;
  }
  return target instanceof HTMLElement && target.isContentEditable;
}

function queryElements() {
  const ids = {
    stage: "stage",
    cam: "cam",
    fx: "fx",
    rig: "rig",
    caption: "caption",
    finale: "finale",
    btnPlay: "btn-play",
    btnReplay: "btn-replay",
    btnSkip: "btn-skip",
    btnSound: "btn-sound",
    scrub: "scrub",
  };
  const els = {};
  const missing = [];
  for (const [key, id] of Object.entries(ids)) {
    const node = document.getElementById(id);
    if (!node) missing.push(`#${id}`);
    els[key] = node;
  }
  const actButtons = Array.from(document.querySelectorAll("[data-act-seek]"));
  if (actButtons.length !== EXPECTED_ACT_BUTTONS) {
    missing.push(`[data-act-seek] (expected ${EXPECTED_ACT_BUTTONS}, found ${actButtons.length})`);
  }
  if (missing.length > 0) {
    console.error("scene.js: missing required DOM elements:", missing.join(", "));
    return null;
  }
  els.actButtons = actButtons;
  els.singleKeys = document.getElementById("single-keys");
  return els;
}

function createModules(els, onInvalidated) {
  let vfx = null;
  let characters = null;
  let audio = null;

  try {
    vfx = createVFX(els.fx, els.stage, { onInvalidated });
  } catch (err) {
    console.error("scene.js: createVFX failed; continuing without VFX layer.", err);
  }

  try {
    characters = createCharacters(els.rig, {});
  } catch (err) {
    console.error("scene.js: createCharacters failed; continuing without character rig.", err);
  }

  try {
    audio = createSoundtrack();
  } catch (err) {
    console.error("scene.js: createSoundtrack failed; continuing silently.", err);
  }

  return { vfx, characters, audio };
}

function boot() {
  const els = queryElements();
  if (!els) return;

  let renderDirty = true;
  const markRenderDirty = () => { renderDirty = true; };
  const { vfx, characters, audio } = createModules(els, markRenderDirty);

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = mq.matches;
  const initial = parseInitialState(reduced);

  let t = initial.t;
  let playing = initial.playing;
  let clock = 0;
  let lastTs = null;
  let resumeOnVisible = false;
  let isScrubbing = false;
  let resizePending = false;
  let lastRenderedT = NaN;
  let burstWasActive = false;
  let singleKeysOn = els.singleKeys ? els.singleKeys.checked : true;

  let targetX = 0;
  let targetY = 0;
  let px = 0;
  let py = 0;

  let lastAct = -1;
  let lastCueIndex = -2;
  let lastFinaleVisible = null;
  let lastScrubValue = "";
  let lastValueText = "";
  let lastCamTransform = "";

  const state = {
    t,
    clock,
    dt: 0,
    act: currentAct(t),
    reduced,
    paused: !playing,
    pointer: { x: 0, y: 0 },
  };

  function setMotionDataset() {
    els.stage.dataset.motion = reduced ? "reduced" : "full";
  }

  function setPlaying(nextPlaying) {
    const next = Boolean(nextPlaying);
    if (next !== playing) {
      playing = next;
      renderDirty = true;
    }
    const label = playing ? "Pause" : "Play";
    if (els.btnPlay.textContent !== label) {
      els.btnPlay.textContent = label;
    }
  }

  function resetAudio() {
    if (audio) audio.reset();
  }

  function seekTo(nextTime, keepPlaying) {
    t = clamp(nextTime, 0, STORY_DURATION);
    renderDirty = true;
    setPlaying(keepPlaying);
    resetAudio();
    syncUI(currentAct(t));
  }

  function replay() {
    resumeOnVisible = false;
    t = 0;
    clock = 0;
    renderDirty = true;
    setPlaying(true);
    resetAudio();
    syncUI(currentAct(t));
  }

  function skipToFinale() {
    resumeOnVisible = false;
    t = ACTS[4].start;
    renderDirty = true;
    setPlaying(true);
    resetAudio();
    syncUI(currentAct(t));
  }

  function toggleSound() {
    if (!audio) return;
    const on = !audio.isEnabled();
    audio.setEnabled(on);
    const enabled = audio.isEnabled();
    els.btnSound.setAttribute("aria-pressed", String(enabled));
    els.btnSound.textContent = enabled ? "Sound: on" : "Sound: off";
  }

  function updateActUI(act) {
    if (act === lastAct) return;
    lastAct = act;
    els.stage.dataset.act = String(act);
    for (const btn of els.actButtons) {
      if (Number(btn.dataset.actSeek) === act) {
        btn.setAttribute("aria-current", "step");
      } else {
        btn.removeAttribute("aria-current");
      }
    }
  }

  function setCaption(time) {
    const idx = activeCaptionIndex(time);
    if (idx === lastCueIndex) return;
    lastCueIndex = idx;
    els.caption.textContent = idx === -1 ? "" : CAPTIONS[idx].text;
  }

  function updateFinale(time, act) {
    const visible = time >= FINALE_TIME || (reduced && act === 5);
    if (visible === lastFinaleVisible) return;
    lastFinaleVisible = visible;
    els.finale.dataset.visible = visible ? "true" : "false";
  }

  function updateScrub(time, act) {
    if (!isScrubbing) {
      const nextValue = time.toFixed(2);
      if (nextValue !== lastScrubValue) {
        lastScrubValue = nextValue;
        els.scrub.value = nextValue;
      }
    }

    const valueText = `Act ${act} of ${ACTS.length}, ${time.toFixed(1)} seconds`;
    if (valueText !== lastValueText) {
      lastValueText = valueText;
      els.scrub.setAttribute("aria-valuetext", valueText);
    }
  }

  function applyCamera(frameDt, time) {
    if (reduced) {
      px = 0;
      py = 0;
    } else {
      const factor = 1 - Math.exp(-frameDt * PARALLAX_SMOOTH);
      px += (targetX - px) * factor;
      py += (targetY - py) * factor;
    }

    const recoilY = computeRecoilY(time, reduced);
    const tx = (px * PARALLAX_PX).toFixed(3);
    const ty = (py * PARALLAX_PX + recoilY).toFixed(3);
    const rx = (py * -PARALLAX_DEG).toFixed(3);
    const ry = (px * PARALLAX_DEG).toFixed(3);
    const transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;

    if (transform !== lastCamTransform) {
      lastCamTransform = transform;
      els.cam.style.transform = transform;
    }
  }

  function syncUI(act) {
    updateActUI(act);
    setCaption(t);
    updateFinale(t, act);
    updateScrub(t, act);
  }

  function updatePointerTarget(event) {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width <= 0 || height <= 0) return;
    targetX = clamp((event.clientX / width) * 2 - 1, -1, 1);
    targetY = clamp((event.clientY / height) * 2 - 1, -1, 1);
  }

  function clearPointerTarget() {
    targetX = 0;
    targetY = 0;
  }

  function onStagePointerDown(event) {
    const target = event.target;
    if (target instanceof Element && target.closest(IGNORE_BURST_SEL)) return;
    renderDirty = true;
  }

  function onMotionChange(event) {
    reduced = event.matches;
    renderDirty = true;
    setMotionDataset();
    if (reduced) {
      targetX = 0;
      targetY = 0;
      px = 0;
      py = 0;
    }
    const act = currentAct(t);
    applyCamera(0, t);
    updateFinale(t, act);
  }

  function syncState(act, frameDt) {
    state.t = t;
    state.clock = clock;
    state.dt = playing ? frameDt : 0;
    state.act = act;
    state.reduced = reduced;
    state.paused = !playing;
    state.pointer.x = px;
    state.pointer.y = py;
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (playing) {
        setPlaying(false);
        resumeOnVisible = true;
        // Silence audio immediately because rAF is throttled in hidden tabs.
        if (audio) {
          syncState(currentAct(t), 0);
          audio.update(state);
        }
      }
      return;
    }

    lastTs = null;
    if (resumeOnVisible) {
      resumeOnVisible = false;
      setPlaying(true);
      if (audio) {
        syncState(currentAct(t), 0);
        audio.update(state);
      }
    }
  }

  function onKey(event) {
    if (event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const target = event.target;
    if (isTextInput(target)) return;

    if (event.code === "Space" || event.key === " ") {
      if (isSpaceExempt(target)) return;
      event.preventDefault();
      if (event.repeat) return;
      resumeOnVisible = false;
      setPlaying(!playing);
      return;
    }

    if (event.key === "r" || event.key === "R") {
      if (!singleKeysOn || isSingleKeyExempt(target) || event.repeat) return;
      replay();
      return;
    }

    if (event.key === "m" || event.key === "M") {
      if (!singleKeysOn || isSingleKeyExempt(target) || event.repeat) return;
      toggleSound();
      return;
    }

    if (isRangeInput(target)) return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      resumeOnVisible = false;
      seekTo(t - 1, false);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      resumeOnVisible = false;
      seekTo(t + 1, false);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const targetAct = Math.max(1, currentAct(t) - 1);
      seekTo(ACTS[targetAct - 1].start, playing);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const targetAct = Math.min(ACTS.length, currentAct(t) + 1);
      seekTo(ACTS[targetAct - 1].start, playing);
    }
  }

  function scheduleResize() {
    if (resizePending) return;
    resizePending = true;
    requestAnimationFrame(() => {
      resizePending = false;
      if (vfx) vfx.resize();
      renderDirty = true;
    });
  }

  function tick(now) {
    const dtRaw = lastTs === null ? 0 : Math.max(0, (now - lastTs) / 1000);
    lastTs = now;
    const frameDt = Math.min(dtRaw, MAX_FRAME_DT);

    if (playing) {
      t = Math.min(t + frameDt, STORY_DURATION);
      clock += frameDt;
    }

    const act = currentAct(t);

    // Use unclamped-by-pause frameDt so pointer parallax responds while scrubbing.
    applyCamera(frameDt, t);

    const burstNow = vfx ? vfx.hasActiveBurst() : false;
    const shouldRender = renderDirty || playing || t !== lastRenderedT || burstNow || burstWasActive;
    if (shouldRender) {
      syncState(act, frameDt);

      if (vfx) vfx.update(state);
      if (characters) characters.update(state);
      if (audio) audio.update(state);

      renderDirty = false;
      lastRenderedT = t;
      burstWasActive = burstNow;
      syncUI(act);
    }

    requestAnimationFrame(tick);
  }

  els.btnPlay.addEventListener("click", () => {
    resumeOnVisible = false;
    setPlaying(!playing);
  });
  els.btnReplay.addEventListener("click", replay);
  els.btnSkip.addEventListener("click", skipToFinale);
  els.btnSound.addEventListener("click", toggleSound);

  for (const btn of els.actButtons) {
    btn.addEventListener("click", () => {
      const actNum = Number(btn.dataset.actSeek);
      if (!Number.isInteger(actNum) || actNum < 1 || actNum > ACTS.length) return;
      seekTo(ACTS[actNum - 1].start, playing);
    });
  }

  els.scrub.addEventListener("pointerdown", () => {
    isScrubbing = true;
  });
  const endScrub = () => {
    isScrubbing = false;
  };
  els.scrub.addEventListener("pointerup", endScrub);
  els.scrub.addEventListener("pointercancel", endScrub);
  window.addEventListener("pointerup", endScrub);
  window.addEventListener("pointercancel", endScrub);

  els.scrub.addEventListener("input", () => {
    resumeOnVisible = false;
    const val = Number(els.scrub.value);
    if (!Number.isFinite(val)) return;
    t = clamp(val, 0, STORY_DURATION);
    lastScrubValue = t.toFixed(2);
    renderDirty = true;
    setPlaying(false);
    resetAudio();
    syncUI(currentAct(t));
  });

  els.stage.addEventListener("pointerdown", onStagePointerDown, { passive: true });
  els.stage.addEventListener("pointermove", updatePointerTarget);
  els.stage.addEventListener("pointerleave", clearPointerTarget);
  if (els.singleKeys) {
    els.singleKeys.addEventListener("change", () => {
      singleKeysOn = els.singleKeys.checked;
    });
  }
  mq.addEventListener("change", onMotionChange);
  document.addEventListener("visibilitychange", onVisibilityChange);
  document.addEventListener("keydown", onKey);
  window.addEventListener("resize", scheduleResize);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(scheduleResize);
    observer.observe(els.stage);
  }

  setMotionDataset();
  setPlaying(playing);
  applyCamera(0, t);
  syncUI(currentAct(t));
  requestAnimationFrame(tick);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
