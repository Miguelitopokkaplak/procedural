// engine.js — Bucle principal, entrada (táctil/teclado), pila de escenas, diálogos y transiciones.
import { initRenderer, beginFrame, W, H, rect, text, panel, wrap, measure, cursor, arrowDown, PAL } from './renderer.js';
import * as Audio from './audio.js';

export const Game = {
  G: null, // estado de partida
  overworld: null,
  ui: { openExport: null, openImport: null }, // enganchados por React
  status: { muted: false, paused: false },
  listeners: new Set(),
};
function notify() {
  Game.listeners.forEach((f) => f({ ...Game.status }));
}

// ---------------- Entrada ----------------
const DIRS = ['up', 'down', 'left', 'right'];
export const Input = {
  held: new Set(),
  queue: [],
  frame: new Set(),
  holdT: {},
  down(k) {
    Audio.initAudio();
    if (!this.held.has(k)) {
      this.held.add(k);
      this.queue.push(k);
      this.holdT[k] = 0;
    }
  },
  up(k) {
    this.held.delete(k);
  },
  releaseAll() {
    this.held.clear();
    this.queue.length = 0;
  },
  update(dt) {
    this.frame = new Set(this.queue);
    this.queue.length = 0;
    for (const k of DIRS) {
      if (this.held.has(k)) {
        this.holdT[k] = (this.holdT[k] || 0) + dt;
        if (this.holdT[k] > 0.3) {
          this.holdT[k] = 0.3 - 0.11;
          this.frame.add(k);
        }
      }
    }
  },
  pressed(k) {
    return this.frame.has(k);
  },
  isDown(k) {
    return this.held.has(k);
  },
  consume() {
    this.frame = new Set();
  },
};

const KEYMAP = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  z: 'a', Z: 'a', Enter: 'a', ' ': 'a',
  x: 'b', X: 'b', Backspace: 'b', Escape: 'b',
  m: 'menu', M: 'menu', Shift: 'menu', Tab: 'menu',
};
function onKeyDown(e) {
  const k = KEYMAP[e.key];
  if (k) {
    e.preventDefault();
    if (!e.repeat) Input.down(k);
  }
}
function onKeyUp(e) {
  const k = KEYMAP[e.key];
  if (k) Input.up(k);
}

// ---------------- Escenas ----------------
const scenes = [];
export function pushScene(s) {
  scenes.push(s);
  if (s.enter) s.enter();
  return s;
}
export function popScene() {
  const s = scenes.pop();
  if (s && s.exit) s.exit();
  return s;
}
export function replaceAll(s) {
  while (scenes.length) popScene();
  pushScene(s);
}
export function topScene() {
  return scenes[scenes.length - 1];
}

// ---------------- Temporizadores y fundidos ----------------
const timers = [];
export function wait(sec) {
  return new Promise((res) => timers.push({ t: sec, res }));
}
const fadeState = { a: 0, target: 0, speed: 4, color: '#000', res: null };
export function fadeTo(a, dur = 0.25, color) {
  if (color) fadeState.color = color;
  fadeState.target = a;
  fadeState.speed = Math.abs(a - fadeState.a) / Math.max(0.01, dur);
  return new Promise((res) => {
    if (fadeState.res) fadeState.res();
    fadeState.res = res;
    if (Math.abs(fadeState.a - a) < 0.001) {
      fadeState.res = null;
      res();
    }
  });
}
export function setFade(a, color = '#000') {
  fadeState.a = a;
  fadeState.target = a;
  fadeState.color = color;
}
function updateFade(dt) {
  if (fadeState.a === fadeState.target) return;
  const d = fadeState.speed * dt;
  if (Math.abs(fadeState.target - fadeState.a) <= d) fadeState.a = fadeState.target;
  else fadeState.a += Math.sign(fadeState.target - fadeState.a) * d;
  if (fadeState.a === fadeState.target && fadeState.res) {
    const r = fadeState.res;
    fadeState.res = null;
    r();
  }
}
export async function battleFlash() {
  Audio.sfx('encounter');
  for (let i = 0; i < 3; i++) {
    await fadeTo(0.85, 0.07, '#ffffff');
    await fadeTo(0, 0.07, '#ffffff');
  }
  await fadeTo(1, 0.25, '#000');
}

// ---------------- Diálogo ----------------
const BOX_Y = H - 50;
class Dialog {
  constructor(pages, resolve, opts = {}) {
    this.transparent = true;
    this.raw = pages;
    this.resolve = resolve;
    this.opts = opts;
    this.page = 0;
    this.shown = 0;
    this.hold = 0;
    this.pages = null;
    this.blink = 0;
  }
  prepare() {
    this.pages = [];
    for (const p of this.raw) {
      const lines = wrap(p, W - 8 - 16);
      for (let i = 0; i < lines.length; i += 3) this.pages.push(lines.slice(i, i + 3));
    }
  }
  update(dt) {
    if (!this.pages) this.prepare();
    const pg = this.pages[this.page];
    const total = pg.join('\n').length;
    this.blink += dt;
    const adv = Input.pressed('a') || Input.pressed('b');
    if (this.shown < total) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(total, this.shown + dt * 55);
      if (Math.floor(this.shown) % 3 === 0 && Math.floor(this.shown) !== before) Audio.sfx('text');
      if (adv) this.shown = total;
      return;
    }
    this.hold += dt;
    if (adv || (this.opts.auto && this.hold > this.opts.auto)) {
      this.hold = 0;
      this.shown = 0;
      this.page++;
      if (this.page >= this.pages.length) {
        popScene();
        this.resolve();
      } else Audio.sfx('select');
    }
  }
  draw() {
    if (!this.pages) this.prepare();
    panel(4, BOX_Y, W - 8, 46);
    const pg = this.pages[Math.min(this.page, this.pages.length - 1)];
    let n = Math.floor(this.shown);
    pg.forEach((ln, i) => {
      const part = ln.slice(0, Math.max(0, n));
      n -= ln.length + 1;
      if (part) text(part, 12, BOX_Y + 8 + i * 11, PAL.ink);
    });
    const total = pg.join('\n').length;
    if (this.shown >= total && Math.floor(this.blink * 3) % 2 === 0 && !this.opts.auto) arrowDown(W - 18, BOX_Y + 36, PAL.red);
  }
}

export function say(t, opts) {
  const G = Game.G;
  const name = G ? G.player.name : 'AZUL';
  const arr = (Array.isArray(t) ? t : [t]).map((s) => String(s).replace(/\{p\}/g, name));
  return new Promise((res) => pushScene(new Dialog(arr, res, opts)));
}

// ---------------- Menú de opciones ----------------
class Choice {
  constructor(options, resolve, cfg = {}) {
    this.transparent = true;
    this.options = options;
    this.resolve = resolve;
    this.cfg = cfg;
    this.i = cfg.start || 0;
  }
  update() {
    const n = this.options.length;
    if (Input.pressed('up')) {
      this.i = (this.i + n - 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('down')) {
      this.i = (this.i + 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('a')) {
      Audio.sfx('confirm');
      popScene();
      this.resolve(this.i);
    } else if (Input.pressed('b') && this.cfg.cancel) {
      Audio.sfx('back');
      popScene();
      this.resolve(-1);
    }
  }
  draw() {
    const w = Math.max(...this.options.map((o) => measure(o))) + 24;
    const h = this.options.length * 12 + 10;
    const x = this.cfg.x !== undefined ? this.cfg.x : W - w - 4;
    const y = this.cfg.y !== undefined ? this.cfg.y : BOX_Y - h - 2;
    panel(x, y, w, h);
    this.options.forEach((o, i) => text(o, x + 16, y + 7 + i * 12, PAL.ink));
    cursor(x + 7, y + 8 + this.i * 12, PAL.red);
  }
}
export function choice(options, cfg) {
  return new Promise((res) => pushScene(new Choice(options, res, cfg)));
}

// ---------------- Bucle ----------------
let canvasEl = null;
let rafId = 0;
let last = 0;
let running = false;

function frame(ts) {
  if (!running) return;
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
  last = ts;
  if (!Game.status.paused) {
    Input.update(dt);
    for (let i = timers.length - 1; i >= 0; i--) {
      timers[i].t -= dt;
      if (timers[i].t <= 0) {
        const r = timers[i].res;
        timers.splice(i, 1);
        r();
      }
    }
    const top = scenes[scenes.length - 1];
    if (top && top.update) top.update(dt);
    updateFade(dt);
    if (Game.G && Game.G.flags.intro) Game.G.play += dt;
  }
  draw();
}

function draw() {
  beginFrame();
  let start = scenes.length - 1;
  while (start > 0 && scenes[start].transparent) start--;
  for (let i = Math.max(0, start); i < scenes.length; i++) if (scenes[i].draw) scenes[i].draw();
  if (fadeState.a > 0.001) rect(0, 0, W, H, fadeState.color, fadeState.a);
  if (Game.status.paused) {
    rect(0, 0, W, H, '#000', 0.6);
    panel(34, 78, 92, 36);
    text('PAUSA', 80, 86, PAL.ink, { align: 'center' });
    text('Pulsa ▶ para seguir', 80, 99, PAL.ink2, { align: 'center', font: 'bold 6px "Courier New", monospace' });
  }
}

function onVisibility() {
  if (document.hidden && !Game.status.paused) setPause(true);
}

export function startEngine(canvas) {
  if (running) return;
  canvasEl = canvas;
  initRenderer(canvas);
  running = true;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('blur', Input.releaseAll.bind(Input));
  last = performance.now();
  rafId = requestAnimationFrame(frame);
}
export function stopEngine() {
  running = false;
  cancelAnimationFrame(rafId);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  document.removeEventListener('visibilitychange', onVisibility);
  Audio.stopMusic();
  canvasEl = null;
}

// ---------------- Pausa / silencio ----------------
export function setPause(p) {
  Game.status.paused = !!p;
  Audio.setPaused(!!p);
  Input.releaseAll();
  notify();
}
export function togglePause() {
  setPause(!Game.status.paused);
}
export function setMute(m) {
  Game.status.muted = !!m;
  Audio.setMuted(!!m);
  if (Game.G) Game.G.opts.muted = !!m;
  notify();
}
export function toggleMute() {
  setMute(!Game.status.muted);
}
export function subscribe(fn) {
  Game.listeners.add(fn);
  fn({ ...Game.status });
  return () => Game.listeners.delete(fn);
}
