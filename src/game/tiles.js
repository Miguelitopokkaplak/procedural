// tiles.js — Tiles del mapa pintados píxel a píxel (ruido determinista + matrices).
import { makeCanvas } from './renderer.js';

function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}
const fill = (g, x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const px = (g, x, y, c) => fill(g, x, y, 1, 1, c);

function speckle(g, base, cols, seed, density = 0.18) {
  fill(g, 0, 0, 16, 16, base);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const r = hash(x, y, seed);
      if (r < density) px(g, x, y, cols[Math.floor(hash(y, x, seed + 7) * cols.length)]);
    }
}
const grassBg = (g) => speckle(g, '#5fbf5a', ['#4aa84e', '#7dd27a', '#52b552'], 1, 0.2);
const floorBg = (g) => {
  fill(g, 0, 0, 16, 16, '#d9a86a');
  for (let i = 0; i < 16; i += 4) fill(g, 0, i + 3, 16, 1, '#c08c50');
  for (let i = 0; i < 4; i++) fill(g, ((i * 7) % 16), i * 4, 1, 3, '#c9955a');
};
const wallBg = (g) => {
  fill(g, 0, 0, 16, 16, '#f0e6c8');
  for (let i = 3; i < 16; i += 4) fill(g, 0, i, 16, 1, '#d8ccaa');
  fill(g, 0, 15, 16, 1, '#b8a982');
};

const P = {
  '.': (g) => grassBg(g),
  ',': (g) => {
    fill(g, 0, 0, 16, 16, '#3f9e4a');
    for (let y = 0; y < 16; y += 4)
      for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) {
        fill(g, x, y + 1, 1, 3, '#7fd36f');
        fill(g, x + 1, y + 2, 1, 2, '#2b7a3a');
        fill(g, x + 2, y, 1, 4, '#2b7a3a');
        px(g, x, y, '#a5ec8e');
      }
  },
  T: (g) => {
    fill(g, 0, 0, 16, 16, '#2a6b34');
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 6.5);
        if (d < 7.6) {
          const c = d > 6.6 ? '#1f4a28' : y < 6 && x < 8 ? '#5fc05a' : hash(x, y, 3) < 0.25 ? '#2f7a3a' : '#3f9e4a';
          px(g, x, y, c);
        }
      }
    fill(g, 6, 12, 4, 4, '#6b4a2a');
    fill(g, 6, 12, 1, 4, '#8a6238');
    fill(g, 9, 12, 1, 4, '#4a321c');
    fill(g, 0, 13, 6, 3, '#2a6b34');
    fill(g, 10, 13, 6, 3, '#2a6b34');
  },
  '=': (g) => speckle(g, '#d8c08a', ['#c4aa72', '#e8d4a0', '#cdb47c'], 5, 0.22),
  '~': (g, f) => {
    fill(g, 0, 0, 16, 16, '#3f7fdc');
    for (let y = 0; y < 16; y += 4) {
      const o = (f * 4 + y * 2) % 16;
      fill(g, o, y + 1, 4, 1, '#7fb2f0');
      fill(g, (o + 8) % 16, y + 3, 3, 1, '#2f66b8');
    }
  },
  F: (g) => {
    grassBg(g);
    fill(g, 1, 4, 14, 2, '#8a5a2b');
    fill(g, 1, 9, 14, 2, '#8a5a2b');
    fill(g, 1, 4, 14, 1, '#b07a45');
    fill(g, 1, 9, 14, 1, '#b07a45');
    for (const x of [1, 7, 13]) {
      fill(g, x, 2, 2, 12, '#a06a35');
      fill(g, x + 1, 2, 1, 12, '#6b4420');
    }
  },
  '*': (g) => {
    grassBg(g);
    const cols = ['#e8454b', '#f6d44a', '#ffffff', '#c76bd8'];
    for (let i = 0; i < 6; i++) {
      const x = 1 + Math.floor(hash(i, 1, 9) * 13), y = 1 + Math.floor(hash(i, 2, 9) * 13);
      px(g, x, y, cols[i % 4]);
      px(g, x + 1, y, cols[i % 4]);
      px(g, x, y + 1, '#2b7a3a');
    }
  },
  R: (g) => roof(g, '#c0392b', '#e0594a', '#8e2a20'),
  B: (g) => roof(g, '#3f6fc0', '#6a96e0', '#2a4f90'),
  W: (g) => wallBg(g),
  N: (g) => {
    wallBg(g);
    fill(g, 3, 3, 10, 9, '#5a3a1a');
    fill(g, 4, 4, 8, 7, '#8fd0f0');
    fill(g, 4, 4, 3, 2, '#d6f1ff');
    fill(g, 7, 4, 1, 7, '#5a3a1a');
    fill(g, 4, 7, 8, 1, '#5a3a1a');
  },
  D: (g) => {
    wallBg(g);
    fill(g, 3, 1, 10, 15, '#4a2a12');
    fill(g, 4, 2, 8, 14, '#8a5428');
    fill(g, 4, 2, 8, 1, '#a86a38');
    fill(g, 7, 2, 1, 14, '#6e4020');
    px(g, 10, 9, '#f2c230');
    px(g, 5, 15, '#2b1a0c');
  },
  S: (g) => {
    grassBg(g);
    fill(g, 7, 8, 2, 7, '#6b4a2a');
    fill(g, 2, 2, 12, 8, '#4a321c');
    fill(g, 3, 3, 10, 6, '#c8964e');
    fill(g, 4, 5, 8, 1, '#7a5428');
    fill(g, 4, 7, 6, 1, '#7a5428');
  },
  p: (g) => floorBg(g),
  w: (g) => {
    fill(g, 0, 0, 16, 16, '#b9b3d6');
    fill(g, 0, 0, 16, 2, '#8d86b8');
    fill(g, 0, 10, 16, 6, '#8d86b8');
    fill(g, 0, 10, 16, 1, '#6e6898');
    for (let x = 0; x < 16; x += 4) fill(g, x, 2, 1, 8, '#a6a0c8');
  },
  c: (g) => {
    floorBg(g);
    fill(g, 0, 2, 16, 12, '#7a4a22');
    fill(g, 0, 2, 16, 4, '#c28f55');
    fill(g, 0, 6, 16, 1, '#4a2a12');
    for (let x = 2; x < 16; x += 5) fill(g, x, 8, 1, 5, '#5a3414');
  },
  m: (g) => {
    floorBg(g);
    fill(g, 1, 3, 14, 10, '#f4efd8');
    fill(g, 2, 4, 12, 8, '#d9453b');
    fill(g, 4, 6, 8, 1, '#f4efd8');
    fill(g, 4, 9, 8, 1, '#f4efd8');
  },
  x: (g) => {
    floorBg(g);
    fill(g, 1, 0, 14, 16, '#5a3414');
    fill(g, 2, 1, 12, 14, '#7a4a22');
    const bc = ['#d9453b', '#3f74d6', '#f2c230', '#46a64a', '#c76bd8'];
    for (const y of [2, 8]) {
      fill(g, 2, y + 5, 12, 1, '#4a2a12');
      for (let i = 0; i < 6; i++) fill(g, 3 + i * 2, y, 2, 5, bc[(i + y) % 5]);
    }
  },
  h: (g) => {
    floorBg(g);
    fill(g, 1, 2, 14, 13, '#6e6898');
    fill(g, 2, 3, 12, 11, '#e8e8f0');
    fill(g, 3, 4, 10, 5, '#3a3650');
    // corazón
    const heart = ['.aa.aa.', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'];
    heart.forEach((r, j) => [...r].forEach((c, i) => c === 'a' && px(g, 4 + i, 3 + j, '#ff5a6a')));
    fill(g, 4, 11, 3, 2, '#46a64a');
    fill(g, 9, 11, 3, 2, '#f2c230');
  },
  r: (g) => {
    floorBg(g);
    fill(g, 0, 2, 16, 12, '#7a5ab0');
    fill(g, 1, 3, 14, 10, '#9a7ad0');
    fill(g, 3, 5, 10, 6, '#7a5ab0');
    fill(g, 7, 7, 2, 2, '#f5b83d');
  },
  b: (g) => {
    floorBg(g);
    fill(g, 1, 1, 14, 14, '#4a2a12');
    fill(g, 2, 2, 12, 5, '#f4efd8');
    fill(g, 2, 7, 12, 7, '#3f74d6');
    fill(g, 2, 7, 12, 2, '#6a96e0');
    fill(g, 3, 3, 4, 3, '#ffffff');
  },
  t: (g) => {
    floorBg(g);
    fill(g, 2, 3, 12, 9, '#4a2a12');
    fill(g, 3, 4, 10, 6, '#b07a45');
    fill(g, 3, 4, 10, 1, '#d9a86a');
    fill(g, 5, 12, 2, 3, '#4a2a12');
    fill(g, 10, 12, 2, 3, '#4a2a12');
    fill(g, 7, 5, 3, 3, '#f4efd8');
  },
  o: (g) => {
    grassBg(g);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot((x - 7.5) / 7, (y - 9) / 5.5);
        if (d < 1) px(g, x, y, d > 0.85 ? '#4a4a5a' : y < 8 ? '#b8b8c8' : '#8a8a9c');
      }
  },
  P: (g) => {
    floorBg(g);
    fill(g, 5, 10, 6, 5, '#b8603a');
    fill(g, 4, 10, 8, 1, '#d9784a');
    fill(g, 7, 4, 2, 6, '#2b7a3a');
    fill(g, 4, 3, 4, 3, '#46a64a');
    fill(g, 8, 2, 4, 4, '#58b85a');
    fill(g, 5, 6, 3, 2, '#3f9e4a');
  },
};

function roof(g, base, hi, lo) {
  fill(g, 0, 0, 16, 16, base);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    fill(g, 0, y + 3, 16, 1, lo);
    fill(g, 0, y, 16, 1, hi);
    const off = row % 2 ? 4 : 0;
    for (let x = off; x < 16; x += 8) fill(g, x, y, 1, 4, lo);
  }
}

const SOLID = new Set(['T', '~', 'F', 'R', 'B', 'W', 'N', 'S', 'w', 'c', 'x', 'h', 'b', 't', 'o', 'P']);
export function isSolidTile(ch) {
  return SOLID.has(ch);
}
export function isGrassTile(ch) {
  return ch === ',';
}

const cache = new Map();
export function getTile(ch, frame = 0) {
  const fr = ch === '~' ? frame % 2 : 0;
  const key = ch + fr;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  (P[ch] || P['.'])(g, fr);
  cache.set(key, c);
  return c;
}
