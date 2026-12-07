// renderer.js — Canvas retro: resolución lógica 160x192 escalada x3 sin suavizado.
import { TYPES } from './monsters.js';

export const W = 160;
export const H = 192;
export const SCALE = 3;
export const TILE = 16;

export const PAL = {
  ink: '#1c1a26',
  ink2: '#3a3650',
  paper: '#f4efd8',
  paper2: '#d9d1ae',
  shade: '#b3a97c',
  red: '#d9453b',
  green: '#46a64a',
  blue: '#3f74d6',
  yellow: '#f2c230',
  white: '#ffffff',
  black: '#000000',
  gold: '#f5b83d',
  dark: '#14121c',
};

let canvas = null;
let ctx = null;

export function initRenderer(c) {
  canvas = c;
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
export function getCtx() {
  return ctx;
}
export function beginFrame() {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.textBaseline = 'top';
}

export function rect(x, y, w, h, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
  ctx.globalAlpha = 1;
}
export function clear(color = PAL.dark) {
  rect(0, 0, W, H, color);
}

// ---------- Texto ----------
const FONT = 'bold 8px "Courier New", Courier, monospace';
export function text(str, x, y, color = PAL.ink, opts = {}) {
  ctx.font = opts.font || FONT;
  ctx.textBaseline = 'top';
  ctx.textAlign = opts.align || 'left';
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, Math.round(x), Math.round(y));
  ctx.textAlign = 'left';
}
export function measure(str) {
  ctx.font = FONT;
  return ctx.measureText(str).width;
}
export function wrap(str, maxW) {
  const out = [];
  for (const para of String(str).split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (measure(test) > maxW && line) {
        out.push(line);
        line = w;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

// ---------- Matrices de píxeles ----------
export function drawMatrix(rows, x, y, palette, s = 1) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length; i++) {
      const c = palette[r[i]];
      if (c) {
        ctx.fillStyle = c;
        ctx.fillRect(Math.round(x) + i * s, Math.round(y) + j * s, s, s);
      }
    }
  }
}

const ARROW = ['a......', 'aa.....', 'aaa....', 'aaaa...', 'aaa....', 'aa.....', 'a......'];
const ARROW_DOWN = ['aaaaaaa', '.aaaaa.', '..aaa..', '...a...'];
export function cursor(x, y, color = PAL.ink) {
  drawMatrix(ARROW, x, y, { a: color });
}
export function arrowDown(x, y, color = PAL.ink) {
  drawMatrix(ARROW_DOWN, x, y, { a: color });
}

// ---------- Paneles ----------
export function panel(x, y, w, h, style = 'light') {
  const light = style === 'light';
  const border = light ? PAL.ink : PAL.paper;
  const fill = light ? PAL.paper : PAL.ink2;
  const inner = light ? PAL.shade : PAL.ink;
  // esquinas recortadas (estilo píxel)
  rect(x + 1, y, w - 2, h, border);
  rect(x, y + 1, w, h - 2, border);
  rect(x + 2, y + 2, w - 4, h - 4, inner);
  rect(x + 3, y + 3, w - 6, h - 6, fill);
  rect(x + 2, y + 3, 1, h - 6, inner);
}

export function bar(x, y, w, pct, color, bg = PAL.ink) {
  rect(x, y, w, 4, bg);
  rect(x + 1, y + 1, w - 2, 2, '#6b6784');
  const fw = Math.max(0, Math.round((w - 2) * Math.min(1, Math.max(0, pct))));
  if (fw > 0) rect(x + 1, y + 1, fw, 2, color);
}
export function hpColor(p) {
  return p > 0.5 ? PAL.green : p > 0.2 ? PAL.yellow : PAL.red;
}

export function typeBadge(typeId, x, y) {
  const t = TYPES[typeId];
  if (!t) return;
  rect(x, y, 22, 8, PAL.ink);
  rect(x + 1, y + 1, 20, 6, t.color);
  text(t.short, x + 3, y, '#fff', { font: 'bold 6px "Courier New", monospace', shadow: 'rgba(0,0,0,.5)' });
}

export function fade(alpha, color = '#000') {
  rect(0, 0, W, H, color, alpha);
}

// ---------- Sprites cacheados ----------
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}
export function blit(img, x, y, w, h, flip = false, alpha = 1) {
  ctx.globalAlpha = alpha;
  if (flip) {
    ctx.save();
    ctx.translate(Math.round(x) + (w || img.width), Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, w || img.width, h || img.height);
    ctx.restore();
  } else {
    ctx.drawImage(img, Math.round(x), Math.round(y), w || img.width, h || img.height);
  }
  ctx.globalAlpha = 1;
}
