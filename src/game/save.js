// save.js — Persistencia: localStorage con doble ranura, checksum y exportar/importar en texto.
import { SPECIES, MOVES, setUidCounter, getUidCounter, calcStats } from './monsters.js';
import { ITEMS } from './items.js';
import { START } from './maps_act1.js';

const KEY = 'eteria_save_v1';
const KEY_BAK = 'eteria_save_v1_bak';
const PREFIX = 'ETERIA1';
export const VERSION = 1;

export function newGameState() {
  return {
    v: VERSION,
    player: { name: 'AZUL', map: START.map, x: START.x, y: START.y, dir: START.dir },
    party: [],
    box: [],
    bag: {},
    money: 300,
    flags: {},
    dex: { seen: {}, caught: {} },
    play: 0,
    steps: 0,
    uid: getUidCounter(),
    lastHeal: { map: 'santuario', x: 4, y: 5, dir: 3 },
    opts: { muted: false },
    savedAt: 0,
  };
}

function checksum(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// Valida y sanea una partida (protege de saves corruptos o manipulados)
function sanitize(d) {
  if (!d || typeof d !== 'object') return null;
  const base = newGameState();
  const g = { ...base };
  try {
    g.player = {
      name: String((d.player && d.player.name) || 'AZUL').slice(0, 10),
      map: (d.player && d.player.map) || base.player.map,
      x: Number(d.player && d.player.x) | 0,
      y: Number(d.player && d.player.y) | 0,
      dir: Number(d.player && d.player.dir) | 0,
    };
    const cleanMon = (m) => {
      if (!m || !SPECIES[m.sp]) return null;
      const iv = m.iv || { hp: 8, atk: 8, def: 8, spe: 8 };
      const lv = Math.min(100, Math.max(1, m.lv | 0));
      const stats = calcStats(m.sp, lv, iv);
      return {
        uid: m.uid | 0 || getUidCounter(),
        sp: m.sp,
        nick: m.nick ? String(m.nick).slice(0, 10) : null,
        lv,
        exp: Math.max(0, m.exp | 0),
        iv,
        stats,
        hp: Math.min(stats.hp, Math.max(0, m.hp | 0)),
        status: ['ardor', 'toxina', 'estatico', 'sopor'].includes(m.status) ? m.status : null,
        sleep: 0,
        moves: (m.moves || []).filter((x) => MOVES[x.id]).slice(0, 4).map((x) => ({ id: x.id, pp: Math.min(MOVES[x.id].pp, Math.max(0, x.pp | 0)) })),
      };
    };
    g.party = (d.party || []).map(cleanMon).filter(Boolean).slice(0, 6);
    g.box = (d.box || []).map(cleanMon).filter(Boolean);
    g.bag = {};
    for (const k of Object.keys(d.bag || {})) if (ITEMS[k] && d.bag[k] > 0) g.bag[k] = d.bag[k] | 0;
    g.money = Math.max(0, d.money | 0);
    g.flags = d.flags && typeof d.flags === 'object' ? d.flags : {};
    g.dex = { seen: (d.dex && d.dex.seen) || {}, caught: (d.dex && d.dex.caught) || {} };
    g.play = Math.max(0, +d.play || 0);
    g.steps = Math.max(0, d.steps | 0);
    g.lastHeal = d.lastHeal || base.lastHeal;
    g.opts = { muted: !!(d.opts && d.opts.muted) };
    g.uid = Math.max(d.uid | 0, ...g.party.map((m) => m.uid + 1), ...g.box.map((m) => m.uid + 1), 1);
    g.savedAt = d.savedAt || 0;
  } catch (e) {
    return null;
  }
  if (!g.party.length && !g.flags.intro) return g; // partida sin iniciar pero válida
  return g;
}

export function serialize(G) {
  G.uid = getUidCounter();
  G.savedAt = Date.now();
  return JSON.stringify(G);
}

export function saveGame(G) {
  try {
    const json = serialize(G);
    const old = localStorage.getItem(KEY);
    if (old) localStorage.setItem(KEY_BAK, old);
    localStorage.setItem(KEY, checksum(json) + '|' + json);
    return true;
  } catch (e) {
    return false;
  }
}

function parseSlot(raw) {
  if (!raw) return null;
  const i = raw.indexOf('|');
  if (i < 0) return null;
  const sum = raw.slice(0, i), json = raw.slice(i + 1);
  if (checksum(json) !== sum) return null;
  try {
    return sanitize(JSON.parse(json));
  } catch (e) {
    return null;
  }
}

export function loadGame() {
  let g = null;
  try {
    g = parseSlot(localStorage.getItem(KEY)) || parseSlot(localStorage.getItem(KEY_BAK));
  } catch (e) {
    g = null;
  }
  if (g) setUidCounter(g.uid);
  return g;
}
export function hasSave() {
  try {
    return !!(localStorage.getItem(KEY) || localStorage.getItem(KEY_BAK));
  } catch (e) {
    return false;
  }
}
export function deleteSave() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY_BAK);
  } catch (e) {
    /* noop */
  }
}
export function saveInfo() {
  try {
    const g = parseSlot(localStorage.getItem(KEY)) || parseSlot(localStorage.getItem(KEY_BAK));
    if (!g) return null;
    return { name: g.player.name, play: g.play, party: g.party.length, savedAt: g.savedAt };
  } catch (e) {
    return null;
  }
}

// ---- Exportar / importar texto ----
export function exportSave(G) {
  const json = serialize(G);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return `${PREFIX}:${checksum(json)}:${b64}`;
}
export function importSave(text) {
  try {
    const t = String(text).replace(/\s+/g, '');
    const parts = t.split(':');
    if (parts.length < 3 || parts[0] !== PREFIX) return null;
    const json = decodeURIComponent(escape(atob(parts.slice(2).join(':'))));
    if (checksum(json) !== parts[1]) return null;
    const g = sanitize(JSON.parse(json));
    if (g) setUidCounter(g.uid);
    return g;
  } catch (e) {
    return null;
  }
}

export function formatPlay(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}
