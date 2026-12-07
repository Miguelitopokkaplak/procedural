// audio.js — Motor chiptune 100% procedural (Web Audio API). Sin archivos externos.

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let noiseBuf = null;
let muted = false;
let paused = false;
let timer = null;
let current = null; // { name, track, step, nextTime, loop }

const NOTE_IDX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function freq(n) {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 0;
  const semis = NOTE_IDX[m[1]] + (parseInt(m[2], 10) - 4) * 12 - 9;
  return 440 * Math.pow(2, semis / 12);
}
function seq(str, len) {
  const t = str.trim().split(/\s+/).filter((x) => x !== '|');
  while (t.length < len) t.push('-');
  return t.slice(0, len);
}

// ---------- Pistas (pasos de corchea) ----------
const TRACKS = {
  town: {
    bpm: 112, len: 32,
    lead: 'E5 - G5 - E5 - C5 - D5 - F5 - D5 - B4 - C5 - E5 - G5 - C6 - B5 - G5 - E5 - - - D5 - F5 - A5 - G5 - E5 - C5 - - - - -',
    harm: 'C4 - E4 - C4 - E4 - B3 - D4 - B3 - D4 - A3 - C4 - A3 - C4 - G3 - B3 - G3 - B3 -',
    bass: 'C3 - G2 - C3 - G2 - G2 - D3 - G2 - D3 - A2 - E3 - A2 - E3 - F2 - C3 - G2 - D3 -',
    drums: 'k - h - s - h - k - h - s - h - k - h - s - h - k - h - s - h k',
    wave: 'square',
  },
  route: {
    bpm: 128, len: 32,
    lead: 'G4 - A4 B4 D5 - B4 - A4 - G4 - E4 - G4 - A4 - B4 - A4 G4 E4 - - - G4 - A4 B4 D5 - E5 - D5 - B4 - A4 - G4 E4 G4 - - -',
    harm: 'D4 - G4 - D4 - G4 - C4 - E4 - C4 - E4 - D4 - G4 - D4 - G4 - E4 - A4 - E4 - A4 -',
    bass: 'G2 - G2 D3 G2 - G2 - C3 - C3 G3 C3 - C3 - G2 - G2 D3 G2 - G2 - E2 - E2 B2 A2 - A2 -',
    drums: 'k h h h s h h h k h k h s h h h k h h h s h h h k h k h s h s h',
    wave: 'square',
  },
  battle: {
    bpm: 156, len: 32,
    lead: 'A4 A4 - C5 A4 - E5 - D5 - C5 - B4 - A4 - A4 - C5 A4 - G5 - F5 - E5 - D5 - C5 B4 A4 - - - - -',
    harm: 'E4 - E4 - A3 - A3 - D4 - D4 - G3 - G3 - E4 - E4 - A3 - A3 - F4 - F4 - E4 - E4 -',
    bass: 'A2 A2 A3 A2 A2 A3 A2 A3 D3 D3 D4 D3 D3 D4 D3 D4 A2 A2 A3 A2 A2 A3 A2 A3 F2 F2 F3 F2 E2 E2 E3 E2',
    drums: 'k h s h k h s h k k s h k h s s k h s h k h s h k k s h k s s s',
    wave: 'sawtooth',
  },
  trainer: {
    bpm: 168, len: 32,
    lead: 'D5 - D5 F5 A5 - F5 - D5 - C5 - A4 - - - D5 - D5 F5 A5 - C6 - B5 - A5 - G5 - F5 - -',
    harm: 'A3 - A3 - D4 - D4 - A3 - A3 - C4 - C4 - A3 - A3 - D4 - D4 - G3 - G3 - A3 - A3 -',
    bass: 'D2 D2 D3 D2 D2 D3 D2 D3 A2 A2 A3 A2 A2 A3 A2 A3 D2 D2 D3 D2 D2 D3 D2 D3 G2 G2 G3 G2 A2 A2 A3 A2',
    drums: 'k h s h k k s h k h s h k k s s k h s h k k s h k h s h k s k s',
    wave: 'sawtooth',
  },
  shrine: {
    bpm: 80, len: 32,
    lead: 'E5 - - - G5 - - - A5 - - - G5 - - - F5 - - - A5 - - - C6 - - - B5 - - - - -',
    harm: 'C4 - E4 - G4 - E4 - A3 - C4 - E4 - C4 - F3 - A3 - C4 - A3 - G3 - B3 - D4 - B3 -',
    bass: 'C3 - - - - - - - A2 - - - - - - - F2 - - - - - - - G2 - - - - - - -',
    drums: '',
    wave: 'triangle',
  },
  title: {
    bpm: 96, len: 32,
    lead: 'A4 - C5 - E5 - - - D5 - C5 - B4 - - - G4 - B4 - D5 - - - E5 - D5 - C5 - - -',
    harm: 'E4 - A3 - E4 - A3 - D4 - G3 - D4 - G3 - E4 - G3 - E4 - G3 - C4 - A3 - C4 - A3 -',
    bass: 'A2 - - - A2 - - - G2 - - - G2 - - - E2 - - - E2 - - - F2 - - - E2 - - -',
    drums: 'k - - - s - - - k - - - s - - - k - - - s - - - k - k - s - s -',
    wave: 'square',
  },
  victory: {
    bpm: 150, len: 16, loop: false,
    lead: 'C5 C5 C5 - C5 - Ab4 - Bb4 - C5 - - Bb4 C5 - - - - -',
    harm: 'E4 E4 E4 - E4 - C4 - D4 - E4 - - D4 E4 - - - - -',
    bass: 'C3 - C3 - C3 - F2 - G2 - C3 - - - C3 - - - - -',
    drums: 'k - s - k - s - k - s - k s k - - - - -',
    wave: 'square',
  },
};
// Ab/Bb no son notas válidas en el parser: se normalizan a sostenidos.
function norm(str) {
  return str.replace(/\bAb(\d)/g, 'G#$1').replace(/\bBb(\d)/g, 'A#$1');
}
for (const k of Object.keys(TRACKS)) {
  const t = TRACKS[k];
  t.leadS = seq(norm(t.lead), t.len);
  t.harmS = seq(norm(t.harm), t.len);
  t.bassS = seq(norm(t.bass), t.len);
  t.drumS = t.drums ? seq(t.drums, t.len) : [];
}

// ---------- Núcleo ----------
export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.16;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.35;
    sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' && !paused) ctx.resume();
  if (current && !timer) startTimer();
}

function tone(bus, type, f0, f1, dur, vol, when, duty) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  if (type === 'square' && duty && ctx.createPeriodicWave) {
    // pulso con ciclo de trabajo variable
    const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
    for (let i = 1; i < n; i++) imag[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    o.setPeriodicWave(ctx.createPeriodicWave(real, imag));
  }
  o.frequency.setValueAtTime(f0, when);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g);
  g.connect(bus);
  o.start(when);
  o.stop(when + dur + 0.02);
}
function noise(bus, dur, vol, when, hp) {
  if (!ctx) return;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  let node = s;
  if (hp) {
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    s.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(bus);
  s.start(when, Math.random() * 0.5);
  s.stop(when + dur + 0.02);
}

// ---------- Música ----------
function scheduleStep(tr, i, t, stepDur) {
  const lead = tr.leadS[i], harm = tr.harmS[i], bass = tr.bassS[i];
  if (lead && lead !== '-') tone(musicBus, tr.wave === 'sawtooth' ? 'square' : tr.wave, freq(lead), 0, stepDur * 1.6, 0.5, t, 0.5);
  if (harm && harm !== '-') tone(musicBus, 'square', freq(harm), 0, stepDur * 0.9, 0.22, t, 0.25);
  if (bass && bass !== '-') tone(musicBus, 'triangle', freq(bass), 0, stepDur * 1.5, 0.9, t);
  const d = tr.drumS[i];
  if (d === 'k') { tone(musicBus, 'sine', 150, 45, 0.12, 0.9, t); }
  else if (d === 's') noise(musicBus, 0.1, 0.5, t, 1500);
  else if (d === 'h') noise(musicBus, 0.035, 0.22, t, 6000);
}

function pump() {
  if (!ctx || !current || paused) return;
  const tr = current.track;
  const stepDur = 60 / tr.bpm / 2;
  while (current.nextTime < ctx.currentTime + 0.25) {
    if (current.nextTime < ctx.currentTime - 0.1) current.nextTime = ctx.currentTime + 0.02;
    scheduleStep(tr, current.step, current.nextTime, stepDur);
    current.nextTime += stepDur;
    current.step++;
    if (current.step >= tr.len) {
      if (tr.loop === false) {
        const after = current.after;
        stopTimer();
        current = null;
        if (after) setTimeout(() => playMusic(after), 200);
        return;
      }
      current.step = 0;
    }
  }
}
function startTimer() {
  if (timer) return;
  timer = setInterval(pump, 60);
}
function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

export function playMusic(name, opts = {}) {
  if (current && current.name === name && timer) return;
  const track = TRACKS[name];
  if (!track) return;
  current = { name, track, step: 0, nextTime: ctx ? ctx.currentTime + 0.05 : 0, after: opts.after };
  stopTimer();
  if (ctx) startTimer();
}
export function stopMusic() {
  stopTimer();
  current = null;
}
export function currentMusic() {
  return current ? current.name : null;
}

// ---------- SFX ----------
export function sfx(name) {
  if (!ctx || muted || paused) return;
  const t = ctx.currentTime + 0.001;
  const b = sfxBus;
  switch (name) {
    case 'select': tone(b, 'square', 880, 0, 0.05, 0.5, t, 0.5); break;
    case 'confirm': tone(b, 'square', 660, 0, 0.05, 0.5, t, 0.5); tone(b, 'square', 990, 0, 0.08, 0.5, t + 0.05, 0.5); break;
    case 'back': tone(b, 'square', 500, 330, 0.09, 0.5, t, 0.5); break;
    case 'bump': tone(b, 'square', 120, 80, 0.06, 0.6, t, 0.5); break;
    case 'text': tone(b, 'square', 1200, 0, 0.012, 0.15, t, 0.25); break;
    case 'hit': noise(b, 0.12, 0.8, t, 500); tone(b, 'square', 220, 90, 0.12, 0.6, t, 0.5); break;
    case 'super': noise(b, 0.18, 0.9, t, 400); tone(b, 'sawtooth', 400, 80, 0.2, 0.7, t); tone(b, 'square', 900, 300, 0.18, 0.4, t + 0.04, 0.25); break;
    case 'weak': noise(b, 0.08, 0.4, t, 1500); tone(b, 'square', 160, 120, 0.1, 0.4, t, 0.5); break;
    case 'crit': noise(b, 0.2, 1, t, 300); tone(b, 'square', 1200, 200, 0.2, 0.7, t, 0.25); break;
    case 'heal': [523, 659, 784, 1046].forEach((f, i) => tone(b, 'square', f, 0, 0.1, 0.45, t + i * 0.07, 0.5)); break;
    case 'stat_up': tone(b, 'square', 400, 900, 0.18, 0.5, t, 0.25); break;
    case 'stat_down': tone(b, 'square', 700, 250, 0.2, 0.5, t, 0.25); break;
    case 'status': tone(b, 'sawtooth', 300, 200, 0.25, 0.4, t); break;
    case 'encounter': for (let i = 0; i < 6; i++) tone(b, 'square', 300 + (i % 2) * 300 + i * 60, 0, 0.07, 0.5, t + i * 0.06, 0.5); break;
    case 'pact_tick': tone(b, 'triangle', 300, 0, 0.03, 0.4, t); break;
    case 'pact_ok': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(b, 'square', f, 0, 0.12, 0.5, t + i * 0.09, 0.5)); break;
    case 'pact_fail': tone(b, 'sawtooth', 400, 100, 0.4, 0.6, t); break;
    case 'levelup': [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(b, 'square', f, 0, 0.12, 0.5, t + i * 0.09, 0.25)); break;
    case 'faint': tone(b, 'square', 500, 60, 0.6, 0.6, t, 0.5); noise(b, 0.3, 0.4, t + 0.1, 800); break;
    case 'buy': tone(b, 'square', 1200, 0, 0.05, 0.5, t, 0.5); tone(b, 'square', 1600, 0, 0.1, 0.5, t + 0.06, 0.5); break;
    case 'save': [660, 880, 1100].forEach((f, i) => tone(b, 'triangle', f, 0, 0.12, 0.6, t + i * 0.08)); break;
    case 'door': tone(b, 'square', 300, 600, 0.1, 0.4, t, 0.5); noise(b, 0.05, 0.3, t, 2000); break;
    case 'item': [880, 1175, 1568].forEach((f, i) => tone(b, 'square', f, 0, 0.1, 0.5, t + i * 0.07, 0.5)); break;
    case 'evolve': for (let i = 0; i < 12; i++) tone(b, 'square', 400 + i * 80, 0, 0.1, 0.45, t + i * 0.1, 0.25); break;
    default: break;
  }
}

// ---------- Control ----------
export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.value = muted ? 0 : 0.6;
}
export function isMuted() {
  return muted;
}
export function setPaused(p) {
  paused = !!p;
  if (!ctx) return;
  if (paused) {
    ctx.suspend();
  } else {
    ctx.resume();
    if (current) current.nextTime = ctx.currentTime + 0.05;
  }
}
export function isPaused() {
  return paused;
}
