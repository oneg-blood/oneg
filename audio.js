// Procedural soundtrack for the Haemotep story. Muted by default: the graph is
// built only inside setEnabled(true), which scene.js calls from a user click.
// Every sound is generated in code (no fetch). Cues are a pure function of
// state.t, and no timers are used.
const MASTER_PEAK = 0.35;
const FADE_IN_S = 1.2;
const FADE_OUT_S = 0.4;
const PAUSE_FADE_S = 0.3;
const RESUME_FADE_S = 0.6;
const FADE_VOICE_S = 0.15;
const BACKSTEP_S = 0.001; // float jitter tolerance when t moves backwards
const JUMP_S = 0.25; // playback moves at most 0.05 s per frame, so larger steps are seeks
const REVERB_WET = 0.5;

const ACT_STARTS = [0, 4.8, 8.8, 15.5, 21.0];

// Per act: drone gain multiplier and low-pass cutoff in Hz.
const DRONE_BY_ACT = [
  { gain: 0.8, cutoff: 420 }, // I
  { gain: 1.0, cutoff: 420 }, // II: a little louder
  { gain: 1.0, cutoff: 420 }, // III: louder still
  { gain: 1.0, cutoff: 700 }, // IV: brighter
  { gain: 1.0, cutoff: 300 }, // V: warm
];
// Root and fifth, each a pair 1.5 cents apart, about 30 dB under the master.
const DRONE = { hz: [55, 82.5], detune: 1.5, level: 0.03, tc: 0.5 };
// Lub-dub pairs every period from start to end. Peaks are voice levels.
const HEART = { start: 9.0, end: 15.5, period: 0.9, hz: 48, lub: 0.18, dub: 0.12, dubDelay: 0.3 };
const THUMP = { attack: 0.02, tau: 0.06, length: 0.5 }; // tau: about 0.25 s audible decay
// Inharmonic stack. Shares sum to 1, so the stack peaks at GONG.peak.
const GONG = { at: 17.6, hz: 110, peak: 0.25, attack: 0.25, tau: 0.9, length: 7.25 };
const GONG_PARTIALS = [[1, 0.3], [1.51, 0.25], [2.02, 0.2], [2.76, 0.15], [3.9, 0.1]];
// C major. Settles to 80% of peak and holds quietly.
const CHORD = { at: 21.0, hz: [130.8, 196.0, 261.6, 329.6], peak: 0.25, attack: 2.5,
  settle: 0.8, tau: 1.5 };
const IR = { seconds: 3, decay: 6.9 }; // decay: the impulse falls to about -60 dB by its end

function actIndex(t) {
  let i = ACT_STARTS.length - 1;
  while (i > 0 && t < ACT_STARTS[i]) i -= 1;
  return i;
}

// Glides param toward value, frame by frame, from wherever it is now.
function easeTo(param, value, now, timeConstant) {
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, timeConstant);
}

// Linear fade from the current value to value over the given seconds.
function rampTo(param, value, now, seconds) {
  const from = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(from, now);
  param.linearRampToValueAtTime(value, now + seconds);
}

// Stereo noise with an exponential decay, used as the reverb impulse.
function impulse(ac) {
  const n = Math.round(ac.sampleRate * IR.seconds);
  const ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = ir.getChannelData(ch);
    for (let i = 0; i < n; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-IR.decay * i) / n);
    }
  }
  return ir;
}

function buildGraph(ac) {
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 4;
  limiter.connect(ac.destination);

  const master = ac.createGain();
  master.gain.value = 0;
  master.connect(limiter);

  const oneShot = ac.createGain();
  const reverb = ac.createConvolver();
  reverb.buffer = impulse(ac);
  const wet = ac.createGain();
  wet.gain.value = REVERB_WET;
  oneShot.connect(master);
  oneShot.connect(reverb).connect(wet).connect(master);

  const droneFilter = ac.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.value = DRONE_BY_ACT[0].cutoff;
  droneFilter.connect(master);
  const drone = ac.createGain();
  drone.gain.value = 0;
  drone.connect(droneFilter);

  const droneOscs = [];
  for (const hz of DRONE.hz) {
    for (const cents of [0, DRONE.detune]) {
      const osc = ac.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz;
      osc.detune.value = cents;
      osc.connect(drone);
      osc.start();
      droneOscs.push(osc);
    }
  }
  return { master, limiter, oneShot, reverb, wet, drone, droneFilter, droneOscs };
}

export function createSoundtrack() {
  let ctx = null;
  let graph = null;
  let enabled = false;
  let playing = false;
  let prevT = null;
  let voices = [];
  let fadeToken = 0;
  let endMarker = null;

  // Starts one oscillator per [hz, share] pair, each through its own level into vg.
  function startStack(vg, at, end, type, parts) {
    const oscs = parts.map(([hz, share]) => {
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      osc.type = type;
      osc.frequency.value = hz;
      level.gain.value = share;
      osc.connect(level).connect(vg);
      osc.start(at);
      if (Number.isFinite(end)) osc.stop(end);
      return osc;
    });
    voices.push({ vg, oscs, end });
  }

  // Envelope on vg: silence, linear attack to peak, then exponential settle.
  function envelope(vg, at, peak, attack, settle, tau) {
    vg.gain.setValueAtTime(0, at);
    vg.gain.linearRampToValueAtTime(peak, at + attack);
    vg.gain.setTargetAtTime(settle, at + attack, tau);
  }

  function thump(at, peak) {
    const vg = ctx.createGain();
    envelope(vg, at, peak, THUMP.attack, 0, THUMP.tau);
    vg.connect(graph.master);
    startStack(vg, at, at + THUMP.length, "sine", [[HEART.hz, 1]]);
  }

  function lubDub(at) {
    thump(at, HEART.lub);
    thump(at + HEART.dubDelay, HEART.dub);
  }

  function gong(at) {
    const vg = ctx.createGain();
    envelope(vg, at, GONG.peak, GONG.attack, 0, GONG.tau);
    vg.connect(graph.oneShot);
    const parts = GONG_PARTIALS.map(([ratio, share]) => [GONG.hz * ratio, share]);
    startStack(vg, at, at + GONG.length, "sine", parts);
  }

  function chord(at) {
    const vg = ctx.createGain();
    envelope(vg, at, CHORD.peak, CHORD.attack, CHORD.peak * CHORD.settle, CHORD.tau);
    vg.connect(graph.oneShot);
    startStack(vg, at, Infinity, "triangle", CHORD.hz.map((hz) => [hz, 1 / CHORD.hz.length]));
  }

  const cues = [];
  for (let k = 0; HEART.start + k * HEART.period < HEART.end; k += 1) {
    cues.push({ at: HEART.start + k * HEART.period, play: lubDub, fired: false });
  }
  cues.push({ at: GONG.at, play: gong, fired: false }, { at: CHORD.at, play: chord, fired: false });

  // Fades one-shot voices out quickly. The drone is a continuous layer and is left alone.
  function fadeVoices(now) {
    for (const v of voices) {
      rampTo(v.vg.gain, 0, now, FADE_VOICE_S);
      for (const o of v.oscs) o.stop(now + FADE_VOICE_S);
      v.end = now + FADE_VOICE_S;
    }
  }

  // Drops finished voices and disconnects their envelope gains.
  function prune(now) {
    voices = voices.filter((v) => {
      if (v.end >= now) return true;
      v.vg.disconnect();
      return false;
    });
  }

  // Suspends the context once the fade has ended. An ended event on a silent
  // oscillator does this on the audio clock, so no timer is needed.
  function suspendAfterFade(seconds = FADE_OUT_S) {
    const c = ctx;
    const token = fadeToken;
    endMarker = c.createOscillator();
    const silent = c.createGain();
    silent.gain.value = 0;
    endMarker.connect(silent).connect(graph.master);
    endMarker.onended = () => {
      if (token === fadeToken && c.state === "running") c.suspend();
    };
    endMarker.start();
    endMarker.stop(c.currentTime + seconds);
  }

  function setEnabled(on) {
    if (on) {
      if (!ctx) {
        const Ctor = globalThis.AudioContext;
        if (typeof Ctor !== "function") return;
        const audio = new Ctor();
        const built = buildGraph(audio);
        ctx = audio;
        graph = built;
      }
      ctx.resume();
      if (enabled) return;
      enabled = true;
      prevT = null;
      fadeToken += 1;
      if (playing) rampTo(graph.master.gain, MASTER_PEAK, ctx.currentTime, FADE_IN_S);
    } else if (enabled) {
      enabled = false;
      fadeToken += 1;
      rampTo(graph.master.gain, 0, ctx.currentTime, FADE_OUT_S);
      suspendAfterFade();
    }
  }

  // Pause fades master out, then suspends the context, which halts sustained voices
  // such as the finale chord. Resume wakes the context and fades master back in; those
  // voices continue where they stopped. Cues are not fired here: update() handles them.
  function onPlayingChange(now) {
    fadeToken += 1;
    if (playing) {
      ctx.resume();
      rampTo(graph.master.gain, MASTER_PEAK, now, RESUME_FADE_S);
    } else {
      rampTo(graph.master.gain, 0, now, PAUSE_FADE_S);
      suspendAfterFade(PAUSE_FADE_S);
    }
  }

  function update(state) {
    const t = state.t;
    if (!Number.isFinite(t)) return;
    const wasPlaying = playing;
    playing = !state.paused;
    const now = ctx ? ctx.currentTime : 0;
    if (enabled && playing !== wasPlaying) onPlayingChange(now);
    if (graph) {
      prune(now);
      const { gain, cutoff } = DRONE_BY_ACT[actIndex(t)];
      const on = enabled && playing ? 1 : 0;
      easeTo(graph.drone.gain, DRONE.level * gain * on, now, DRONE.tc);
      easeTo(graph.droneFilter.frequency, cutoff, now, DRONE.tc);
    }
    const prev = prevT;
    prevT = t;
    if (prev === null) {
      // First sample after enable or reset: cues at or before t count as passed.
      for (const cue of cues) cue.fired = cue.at <= t;
      return;
    }
    const back = t < prev - BACKSTEP_S;
    const seek = back || t - prev > JUMP_S;
    if (seek) fadeVoices(now);
    if (back) for (const cue of cues) cue.fired = false;
    const live = enabled && playing && !seek;
    for (const cue of cues) {
      if (cue.fired || cue.at <= prev || cue.at > t) continue;
      cue.fired = true;
      if (live) cue.play(now);
    }
  }

  function reset() {
    if (ctx) fadeVoices(ctx.currentTime);
    for (const cue of cues) cue.fired = false;
    prevT = null;
  }

  function destroy() {
    if (!ctx) return;
    const g = graph;
    fadeToken += 1;
    enabled = false;
    for (const v of voices) {
      for (const o of v.oscs) o.stop();
      v.vg.disconnect();
    }
    for (const o of g.droneOscs) o.stop();
    if (endMarker) endMarker.stop();
    const nodes = [g.master, g.limiter, g.oneShot, g.reverb, g.wet, g.drone, g.droneFilter];
    for (const n of [...nodes, ...g.droneOscs]) n.disconnect();
    ctx.close();
    ctx = null;
    graph = null;
    endMarker = null;
    voices = [];
    prevT = null;
    for (const cue of cues) cue.fired = false;
  }

  return { setEnabled, isEnabled: () => enabled, update, reset, destroy };
}
