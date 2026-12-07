// monsters.js — Tipos, movimientos, especies de Ecos y fórmulas de combate.

export const TYPES = {
  comun: { name: 'Común', short: 'COM', color: '#8d8d99', strong: [] },
  flama: { name: 'Flama', short: 'FLA', color: '#e8542c', strong: ['raiz'] },
  marea: { name: 'Marea', short: 'MAR', color: '#3f7fdc', strong: ['flama'] },
  raiz: { name: 'Raíz', short: 'RAI', color: '#4aa84e', strong: ['marea'] },
  trueno: { name: 'Trueno', short: 'TRU', color: '#e5b814', strong: ['brisa'] },
  roca: { name: 'Roca', short: 'ROC', color: '#a07c50', strong: ['trueno'] },
  brisa: { name: 'Brisa', short: 'BRI', color: '#5cc7d8', strong: ['roca'] },
  umbra: { name: 'Umbra', short: 'UMB', color: '#7449b8', strong: ['aurora'] },
  aurora: { name: 'Aurora', short: 'AUR', color: '#e9c36a', strong: ['umbra'] },
};

export function typeEffect(att, def) {
  if (TYPES[att] && TYPES[att].strong.includes(def)) return 2;
  if (TYPES[def] && TYPES[def].strong.includes(att)) return 0.5;
  return 1;
}

export const STATUS = {
  ardor: { name: 'ARD', long: 'Ardor', color: '#e8542c' },
  toxina: { name: 'TOX', long: 'Toxina', color: '#9b4fd0' },
  estatico: { name: 'EST', long: 'Estático', color: '#e5b814' },
  sopor: { name: 'SOP', long: 'Sopor', color: '#7a86a8' },
};

// effect: { status, chance } | { stat, delta, target:'self'|'foe' } | { drain } | { heal }
export const MOVES = {
  embestida: { name: 'Embestida', type: 'comun', pow: 40, acc: 100, pp: 35 },
  zarpazo: { name: 'Zarpazo', type: 'comun', pow: 40, acc: 100, pp: 35 },
  rugido: { name: 'Rugido', type: 'comun', pow: 0, acc: 100, pp: 40, effect: { stat: 'atk', delta: -1, target: 'foe' } },
  refuerzo: { name: 'Refuerzo', type: 'comun', pow: 0, acc: 100, pp: 30, effect: { stat: 'def', delta: 1, target: 'self' } },
  impulso: { name: 'Impulso', type: 'comun', pow: 0, acc: 100, pp: 30, effect: { stat: 'spe', delta: 1, target: 'self' } },
  ascua: { name: 'Ascua', type: 'flama', pow: 40, acc: 100, pp: 25, effect: { status: 'ardor', chance: 10 } },
  brasa: { name: 'Brasa Ardiente', type: 'flama', pow: 65, acc: 100, pp: 15, effect: { status: 'ardor', chance: 15 } },
  torbellino: { name: 'Torbellino Ígneo', type: 'flama', pow: 90, acc: 85, pp: 8, effect: { status: 'ardor', chance: 10 } },
  burbuja: { name: 'Burbuja', type: 'marea', pow: 40, acc: 100, pp: 25 },
  chorro: { name: 'Chorro', type: 'marea', pow: 65, acc: 100, pp: 15 },
  oleada: { name: 'Oleada', type: 'marea', pow: 90, acc: 85, pp: 8 },
  latigo: { name: 'Látigo Vid', type: 'raiz', pow: 45, acc: 100, pp: 25 },
  hoja: { name: 'Hoja Filosa', type: 'raiz', pow: 60, acc: 95, pp: 15, crit: 0.15 },
  drenaje: { name: 'Drenaje', type: 'raiz', pow: 50, acc: 100, pp: 10, effect: { drain: 0.5 } },
  espora: { name: 'Espora Sopor', type: 'raiz', pow: 0, acc: 75, pp: 15, effect: { status: 'sopor', chance: 100 } },
  chispazo: { name: 'Chispazo', type: 'trueno', pow: 40, acc: 100, pp: 25, effect: { status: 'estatico', chance: 10 } },
  descarga: { name: 'Descarga', type: 'trueno', pow: 65, acc: 100, pp: 15, effect: { status: 'estatico', chance: 30 } },
  guijarro: { name: 'Guijarro', type: 'roca', pow: 40, acc: 100, pp: 25 },
  derrumbe: { name: 'Derrumbe', type: 'roca', pow: 75, acc: 90, pp: 10 },
  picoteo: { name: 'Picotazo Aéreo', type: 'brisa', pow: 40, acc: 100, pp: 30 },
  rafaga: { name: 'Ráfaga', type: 'brisa', pow: 55, acc: 95, pp: 20 },
  tajo: { name: 'Tajo Cortante', type: 'brisa', pow: 70, acc: 95, pp: 12, crit: 0.15 },
  sombra: { name: 'Sombra Rápida', type: 'umbra', pow: 40, acc: 100, pp: 30, priority: 1 },
  mordisco: { name: 'Mordisco Umbrío', type: 'umbra', pow: 60, acc: 100, pp: 15 },
  veneno: { name: 'Veneno Nocturno', type: 'umbra', pow: 0, acc: 85, pp: 15, effect: { status: 'toxina', chance: 100 } },
  destello: { name: 'Destello', type: 'aurora', pow: 45, acc: 100, pp: 25 },
  rayo: { name: 'Rayo Alba', type: 'aurora', pow: 70, acc: 100, pp: 12 },
  canto: { name: 'Canto Sanador', type: 'aurora', pow: 0, acc: 100, pp: 10, effect: { heal: 0.5 } },
};

// base: [PS, Ataque, Defensa, Velocidad]
export const SPECIES = {
  cindrel: {
    num: 1, name: 'Cindrel', type: 'flama', base: [42, 54, 43, 65], xp: 64, rare: 1, evo: { lv: 16, to: 'cindrazor' },
    learn: [[1, 'zarpazo'], [1, 'rugido'], [5, 'ascua'], [9, 'impulso'], [13, 'brasa']],
    desc: 'Zorrillo de brasa. Su cola ilumina las noches de Brote.',
    art: { tpl: 'fox', pal: ['#5a1d14', '#f07a2a', '#ffd9a0', '#ffd23f'] },
  },
  cindrazor: {
    num: 2, name: 'Cindrazor', type: 'flama', base: [62, 84, 63, 82], xp: 142, rare: 0.6,
    learn: [[1, 'zarpazo'], [1, 'ascua'], [16, 'brasa'], [22, 'torbellino']],
    desc: 'Guardián de las forjas. Su corona arde al cantar.',
    art: { tpl: 'fox', pal: ['#3d0f1a', '#c9322b', '#f4a259', '#ffe066'], crest: true },
  },
  nerit: {
    num: 3, name: 'Nerit', type: 'marea', base: [48, 48, 65, 43], xp: 64, rare: 1, evo: { lv: 16, to: 'neriton' },
    learn: [[1, 'embestida'], [1, 'burbuja'], [5, 'rugido'], [9, 'chorro'], [13, 'refuerzo']],
    desc: 'Renacuajo de marea. Canta cuando va a llover.',
    art: { tpl: 'frog', pal: ['#12305a', '#3f8fe0', '#bfe6ff', '#7ef0e6'] },
  },
  neriton: {
    num: 4, name: 'Neritón', type: 'marea', base: [72, 66, 85, 60], xp: 142, rare: 0.6,
    learn: [[1, 'burbuja'], [1, 'chorro'], [16, 'refuerzo'], [22, 'oleada']],
    desc: 'Domina las mareas del puerto con un solo croar.',
    art: { tpl: 'frog', pal: ['#0b1f45', '#2a5fc2', '#9cd0f5', '#f6d365'], crest: true },
  },
  brotto: {
    num: 5, name: 'Brotto', type: 'raiz', base: [50, 49, 53, 45], xp: 64, rare: 1, evo: { lv: 16, to: 'brotarbol' },
    learn: [[1, 'embestida'], [1, 'latigo'], [5, 'rugido'], [7, 'espora'], [10, 'drenaje'], [14, 'hoja']],
    desc: 'Brote con patas. La flor de su cabeza indica su humor.',
    art: { tpl: 'sprout', pal: ['#1f4423', '#58b85a', '#cdeea0', '#f06292'] },
  },
  brotarbol: {
    num: 6, name: 'Brotarbol', type: 'raiz', base: [78, 66, 82, 55], xp: 142, rare: 0.6,
    learn: [[1, 'latigo'], [1, 'espora'], [16, 'hoja'], [22, 'drenaje']],
    desc: 'Arbolito andante. Los pájaros anidan en su copa.',
    art: { tpl: 'sprout', pal: ['#143019', '#2f8f46', '#a6d46f', '#e8486f'], crest: true },
  },
  alitu: {
    num: 7, name: 'Alitu', type: 'brisa', base: [40, 46, 40, 58], xp: 50, rare: 0.9, evo: { lv: 18, to: 'alizon' },
    learn: [[1, 'picoteo'], [1, 'impulso'], [8, 'rafaga'], [14, 'tajo']],
    desc: 'Pajarillo curioso de las rutas de Brote.',
    art: { tpl: 'bird', pal: ['#1c4a52', '#6fd0e0', '#f4fbff', '#ffd166'] },
  },
  alizon: {
    num: 8, name: 'Alizón', type: 'brisa', base: [66, 76, 60, 96], xp: 130, rare: 0.5,
    learn: [[1, 'picoteo'], [1, 'rafaga'], [18, 'tajo']],
    desc: 'Surca los vientos del sur sin batir las alas.',
    art: { tpl: 'bird', pal: ['#12343c', '#3aa8c4', '#e6f6fb', '#ff9f1c'], crest: true },
  },
  chispin: {
    num: 9, name: 'Chispín', type: 'trueno', base: [36, 56, 32, 88], xp: 52, rare: 0.85, evo: { lv: 15, to: 'fulgorin' },
    learn: [[1, 'embestida'], [1, 'chispazo'], [6, 'impulso'], [11, 'descarga']],
    desc: 'Roedor eléctrico. Se carga rozando el pelaje.',
    art: { tpl: 'mouse', pal: ['#5a4300', '#ffd93b', '#fff4b0', '#e8453c'] },
  },
  fulgorin: {
    num: 10, name: 'Fulgorín', type: 'trueno', base: [58, 82, 50, 104], xp: 128, rare: 0.5,
    learn: [[1, 'chispazo'], [1, 'impulso'], [15, 'descarga']],
    desc: 'Cuando corre, el aire cruje tras él.',
    art: { tpl: 'mouse', pal: ['#403000', '#f2b705', '#fff0a0', '#3f74d6'], crest: true },
  },
  roquin: {
    num: 11, name: 'Roquín', type: 'roca', base: [44, 62, 100, 20], xp: 54, rare: 0.85, evo: { lv: 16, to: 'pedrusco' },
    learn: [[1, 'embestida'], [1, 'guijarro'], [6, 'refuerzo'], [12, 'derrumbe']],
    desc: 'Piedra que rueda. Odia que lo confundan con una roca.',
    art: { tpl: 'rock', pal: ['#3a2c22', '#a58468', '#d9c3a5', '#6d5442'] },
  },
  pedrusco: {
    num: 12, name: 'Pedrusco', type: 'roca', base: [72, 90, 125, 30], xp: 132, rare: 0.5,
    learn: [[1, 'guijarro'], [1, 'refuerzo'], [16, 'derrumbe']],
    desc: 'Un pequeño risco con mal genio y buen corazón.',
    art: { tpl: 'rock', pal: ['#2c211a', '#7f6650', '#c1a888', '#e0a030'], crest: true },
  },
  polilux: {
    num: 13, name: 'Polilux', type: 'umbra', base: [46, 52, 46, 72], xp: 60, rare: 0.55,
    learn: [[1, 'sombra'], [1, 'rugido'], [7, 'veneno'], [12, 'mordisco']],
    desc: 'Polilla nocturna. Se dice que sigue la luz de los Santuarios.',
    art: { tpl: 'moth', pal: ['#1b1030', '#6b4fa8', '#c8b6ff', '#ff7bd5'] },
  },
  lumina: {
    num: 14, name: 'Lúmina', type: 'aurora', base: [52, 44, 58, 62], xp: 70, rare: 0.35,
    learn: [[1, 'destello'], [1, 'impulso'], [8, 'canto'], [13, 'rayo']],
    desc: 'Fuego fatuo del alba. Casi nadie la ha visto dos veces.',
    art: { tpl: 'wisp', pal: ['#8a6420', '#fff1b8', '#ffffff', '#ffb347'] },
  },
};

// ---------- Fórmulas ----------
let uidCounter = 1;
export function setUidCounter(n) {
  uidCounter = n;
}
export function getUidCounter() {
  return uidCounter;
}

export function expForLevel(lv) {
  return lv * lv * lv;
}
export function levelFromExp(exp) {
  let lv = 1;
  while (lv < 100 && expForLevel(lv + 1) <= exp) lv++;
  return lv;
}

export function calcStats(sp, lv, iv) {
  const s = SPECIES[sp];
  const f = (b, i) => Math.floor(((2 * b + i) * lv) / 100);
  return {
    hp: f(s.base[0], iv.hp) + lv + 10,
    atk: f(s.base[1], iv.atk) + 5,
    def: f(s.base[2], iv.def) + 5,
    spe: f(s.base[3], iv.spe) + 5,
  };
}

export function movesAtLevel(sp, lv) {
  const list = [];
  for (const [l, m] of SPECIES[sp].learn) {
    if (l <= lv && !list.includes(m)) list.push(m);
  }
  return list.slice(-4);
}
export function makeMove(id) {
  return { id, pp: MOVES[id].pp };
}

export function makeMonster(sp, lv) {
  const rnd = () => Math.floor(Math.random() * 16);
  const iv = { hp: rnd(), atk: rnd(), def: rnd(), spe: rnd() };
  const stats = calcStats(sp, lv, iv);
  return {
    uid: uidCounter++,
    sp,
    nick: null,
    lv,
    exp: expForLevel(lv),
    iv,
    stats,
    hp: stats.hp,
    status: null,
    sleep: 0,
    moves: movesAtLevel(sp, lv).map(makeMove),
  };
}

export function monName(m) {
  return m.nick || SPECIES[m.sp].name.toUpperCase();
}

export function recalc(m) {
  const old = m.stats.hp;
  m.stats = calcStats(m.sp, m.lv, m.iv);
  m.hp = Math.min(m.stats.hp, m.hp + (m.stats.hp - old));
}

export function healFull(m) {
  m.hp = m.stats.hp;
  m.status = null;
  m.sleep = 0;
  m.moves.forEach((mv) => (mv.pp = MOVES[mv.id].pp));
}

// Gana EXP. Devuelve lista de eventos de subida de nivel [{lv, learn:[ids]}]
export function gainExp(m, amount) {
  const events = [];
  m.exp += amount;
  while (m.lv < 100 && m.exp >= expForLevel(m.lv + 1)) {
    m.lv++;
    recalc(m);
    const learn = [];
    for (const [l, mv] of SPECIES[m.sp].learn) {
      if (l === m.lv && !m.moves.some((x) => x.id === mv)) learn.push(mv);
    }
    events.push({ lv: m.lv, learn });
  }
  return events;
}

export function evolutionTarget(m) {
  const e = SPECIES[m.sp].evo;
  return e && m.lv >= e.lv ? e.to : null;
}
export function evolve(m, to) {
  const wasDefault = !m.nick;
  m.sp = to;
  if (wasDefault) m.nick = null;
  recalc(m);
}

export function stageMult(s) {
  return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
}

// Cálculo de daño. att/def son combatientes con {mon, stages}
export function calcDamage(att, def, move, forceCrit) {
  const A = att.mon, D = def.mon;
  const atk = A.stats.atk * stageMult(att.stages.atk) * (A.status === 'ardor' ? 0.7 : 1);
  const dfn = D.stats.def * stageMult(def.stages.def);
  const base = ((2 * A.lv) / 5 + 2) * move.pow * (atk / dfn) / 50 + 2;
  const stab = SPECIES[A.sp].type === move.type ? 1.5 : 1;
  const eff = typeEffect(move.type, SPECIES[D.sp].type);
  const critChance = 0.0625 + (move.crit || 0);
  const crit = forceCrit !== undefined ? forceCrit : Math.random() < critChance;
  const rand = 0.85 + Math.random() * 0.15;
  const dmg = Math.max(1, Math.floor(base * stab * eff * (crit ? 1.5 : 1) * rand));
  return { dmg, eff, crit };
}
