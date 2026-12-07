// sprites.js — Sprites 100% procedurales a partir de matrices de píxeles.
// Criaturas: plantillas de media silueta (8 col) que se espejan a 16x16.
import { makeCanvas } from './renderer.js';
import { SPECIES } from './monsters.js';

// Leyenda: o contorno, b cuerpo, l luz, a acento, e ojo, w brillo
const TPL = {
  fox: [
    '..oo....', '.oaao...', '.oabbooo', '.obbbbbb', '.obbwebb', '.obbbbbb',
    '.obbllll', '..oblllo', '..oobbbb', '.oabbbbb', '.oablllb', '.oabllll', '.obbbbbb', '.oobbbbo', '..ooo.oo',
  ],
  frog: [
    '..ooo...', '.oweoooo', '.owwbbbb', '.oobbbbb', 'obbbbbbb', 'obbbbbbb', 'obbaaabb', 'obbbbbbb',
    'obllllll', 'obllllll', 'obllllll', '.obbllll', '.oobbbbb', 'oaaaoooo',
  ],
  sprout: [
    '......aa', '.....aal', '......aa', '.....ooo', '..ooobbb', '.obbbbbb', '.obwebbb', '.obbbbbb', '.obbbbll',
    '.oobbbbb', '..obllll', '..obllll', '..oobbbb', '..oaaooo',
  ],
  bird: [
    '.....aoo', '....obbb', '...obbbb', '..obwebb', '..obbbaa', '..obbbba', '.oobbbbb', 'oblllbbb', 'obllllll',
    'obbbllll', '.oobllll', '..obbbbb', '...ooooo', '...aa.aa', '..aaa.aa',
  ],
  mouse: [
    '.oo.....', 'oaao....', 'oaabo...', '.obbooo.', '.obbbbbb', '.obwebbb', '.obbbbbb', '.oaabbll', '..obbllo',
    '..oobbbb', '.obbbbbb', '.obbllll', '.obbllll', '..oobbbb', '..oo.ooo',
  ],
  rock: [
    '...ooooo', '..oblllb', '.oblbbbb', '.obbwebb', 'obbbbbbb', 'obbaabbb', 'oobbbbaa', 'obbbbbbb', 'oblbbbbb',
    'oblllbbb', 'obbbbbbb', '.obbbbbb', '.ooobbbb', '..oooooo',
  ],
  moth: [
    '..o.....', '...o.oo.', 'oo..obbo', 'oaoooobb', 'oaaaobwe', 'oabbobbb', 'oabbbobb', 'obbbblll', '.obbbbll',
    '..oobbbb', '...oabbb', '....oabb', '.....oob',
  ],
  wisp: [
    '.......a', '......aa', '.....aoo', '....oobb', '...obbbb', '..obwebb', '..obbbbb', '.oblbbbb', '.obllbbb',
    '.oblllll', '.obblllb', '..oobbbb', '...oobbl', '....aooo', '.....aaa',
  ],
};

const cache = new Map();

function buildCreatureGrid(spId, mode) {
  const art = SPECIES[spId].art;
  const t = TPL[art.tpl];
  const grid = Array.from({ length: 16 }, () => Array(16).fill('.'));
  const off = 16 - t.length;
  for (let j = 0; j < t.length; j++) {
    for (let i = 0; i < 8; i++) {
      let c = t[j][i] || '.';
      if (mode === 'back' && (c === 'e' || c === 'w')) c = 'b';
      grid[off + j][i] = c;
      grid[off + j][15 - i] = c;
    }
  }
  if (art.crest) {
    // marcas de evolución: frente, mejillas y hombros
    let y0 = 0;
    while (y0 < 16 && grid[y0].every((c) => c === '.')) y0++;
    for (let y = y0 + 1; y < y0 + 5; y++) {
      if (grid[y][7] === 'b') grid[y][7] = 'a';
      if (grid[y][8] === 'b') grid[y][8] = 'a';
    }
    for (let y = y0 + 6; y < y0 + 10 && y < 16; y++) {
      for (const x of [1, 2, 13, 14]) if (grid[y][x] === 'b') grid[y][x] = 'a';
    }
    if (y0 > 0) {
      grid[y0 - 1][7] = 'a';
      grid[y0 - 1][8] = 'a';
    }
  }
  return grid;
}

export function getCreature(spId, mode = 'front') {
  const key = spId + ':' + mode;
  if (cache.has(key)) return cache.get(key);
  const art = SPECIES[spId].art;
  const [o, b, l, a] = art.pal;
  const flat = (c) => ({ o: c, b: c, l: c, a: c, e: c, w: c });
  const pal = mode === 'dark' ? flat('#0e0c16') : mode === 'white' ? flat('#ffffff') : { o, b, l, a, e: '#1c1a26', w: '#ffffff' };
  const grid = buildCreatureGrid(spId, mode);
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const col = pal[grid[y][x]];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
  cache.set(key, c);
  return c;
}

// ---------- Personajes del mundo ----------
const BODY_DOWN = ['...ooooo', '..ohhhhh', '.ohhhhhh', '.ohhhhss', '.ohssess', '.oosssss', '..ottttt', '.otttttt', '.osttttt', '..oppppp'];
const BODY_UP = ['...ooooo', '..ohhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhhhh', '.oohhhhh', '..ottttt', '.otttttt', '.osttttt', '..oppppp'];
const LEGS_FB = {
  A: ['....opp..ppo....', '....oxx..xxo....'],
  L: ['....opp..ppo....', '...oxxo..oxo....'],
  R: ['....opp..ppo....', '....oxo..oxxo...'],
};
const SIDE = [
  '....oooooo......', '...ohhhhhho.....', '..ohhhhhhhho....', '..ohhhhhhhho....', '..osesshhhho....', '..osssshhho.....',
  '...ossttttto....', '...otttttsto....', '...ottttttto....', '...ooppppppo....',
];
const LEGS_SIDE = {
  A: ['....oppppo......', '....oxxxxo......'],
  L: ['....opp.ppo......', '...oxxo.oxxo....'],
  R: ['....ppp.ppo......', '....oxxoxxo.....'],
};

export const CHAR_PALS = {
  hero: { o: '#1c1a26', h: '#7a3b1e', s: '#f2c9a0', e: '#1c1a26', t: '#d9453b', p: '#3f4f8a', x: '#2b2a3a' },
  rival: { o: '#1c1a26', h: '#e6b422', s: '#f2c9a0', e: '#1c1a26', t: '#3f74d6', p: '#46506e', x: '#2b2a3a' },
  mentor: { o: '#1c1a26', h: '#e8e8ee', s: '#e9bf96', e: '#1c1a26', t: '#8a5a2b', p: '#5a4630', x: '#2b2a3a' },
  girl: { o: '#1c1a26', h: '#c0397a', s: '#f2c9a0', e: '#1c1a26', t: '#f2a6c4', p: '#8a6cc0', x: '#2b2a3a' },
  boy: { o: '#1c1a26', h: '#2b6f3a', s: '#e9bf96', e: '#1c1a26', t: '#f2c230', p: '#3a3a52', x: '#2b2a3a' },
  nurse: { o: '#1c1a26', h: '#f08fb0', s: '#f2c9a0', e: '#1c1a26', t: '#f4efd8', p: '#f4efd8', x: '#c0397a' },
  shop: { o: '#1c1a26', h: '#3b2a1a', s: '#e9bf96', e: '#1c1a26', t: '#46a64a', p: '#4a3a2a', x: '#2b2a3a' },
  velo: { o: '#14121c', h: '#6c6c7c', s: '#d6b08a', e: '#14121c', t: '#74748a', p: '#4c4c5e', x: '#222230' },
  kid: { o: '#1c1a26', h: '#4a2a1a', s: '#f2c9a0', e: '#1c1a26', t: '#e8854a', p: '#2f6f9f', x: '#2b2a3a' },
  old: { o: '#1c1a26', h: '#cfcfd8', s: '#e0b890', e: '#1c1a26', t: '#7a5ab0', p: '#4a3f60', x: '#2b2a3a' },
};

function paintRows(rows, pal, flip) {
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  const startY = 16 - rows.length;
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < 16; i++) {
      const col = pal[rows[j][i]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(flip ? 15 - i : i, startY + j, 1, 1);
    }
  return c;
}
function mirror(half) {
  return half.map((r) => r + r.split('').reverse().join(''));
}

// dir: 0 abajo, 1 izquierda, 2 derecha, 3 arriba. frame: 0..3
export function getChar(look, dir, frame) {
  const f = frame === 1 ? 'L' : frame === 3 ? 'R' : 'A';
  const key = `${look}:${dir}:${f}`;
  if (cache.has(key)) return cache.get(key);
  const pal = CHAR_PALS[look] || CHAR_PALS.hero;
  let rows;
  let flip = false;
  if (dir === 0) rows = mirror(BODY_DOWN).concat(LEGS_FB[f]);
  else if (dir === 3) rows = mirror(BODY_UP).concat(LEGS_FB[f]);
  else {
    rows = SIDE.concat(LEGS_SIDE[f]);
    flip = dir === 2;
  }
  const c = paintRows(rows, pal, flip);
  cache.set(key, c);
  return c;
}

// ---------- Iconos de objetos (matrices 8x8) ----------
export const ICONS = {
  sigil: { rows: ['..aaaa..', '.abbbba.', 'abcbbcba', 'abbccbba', 'abbccbba', 'abcbbcba', '.abbbba.', '..aaaa..'], pal: { a: '#1c1a26', b: '#f4efd8', c: '#7449b8' } },
  potion: { rows: ['...aa...', '...bb...', '..acca..', '.acccca.', '.accdda.', '.accdda.', '.acccca.', '..aaaa..'], pal: { a: '#1c1a26', b: '#b3a97c', c: '#e0e8ff', d: '#d9453b' } },
  heart: { rows: ['.aa..aa.', 'abbaabba', 'abbbbbba', 'abbbbbba', '.abbbba.', '..abba..', '...aa...', '........'], pal: { a: '#1c1a26', b: '#d9453b' } },
  medal: { rows: ['..a..a..', '..ab.ba.', '...aa...', '..aaaa..', '.abccba.', '.abccba.', '..abba..', '...aa...'], pal: { a: '#1c1a26', b: '#c8c8d8', c: '#f5b83d' } },
};
