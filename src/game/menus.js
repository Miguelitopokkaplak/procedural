// menus.js — Título, inicial, menú principal, equipo, mochila, diario, tienda, opciones, evolución.
import { W, H, rect, text, panel, bar, hpColor, typeBadge, cursor, blit, wrap, PAL, drawMatrix, measure } from './renderer.js';
import { Input, Game, pushScene, popScene, say, choice, wait, setMute, setPause } from './engine.js';
import * as Audio from './audio.js';
import { SPECIES, MOVES, STATUS, TYPES, monName, expForLevel, evolve } from './monsters.js';
import { ITEMS, applyItem, takeItem, addItem } from './items.js';
import { getCreature, ICONS } from './sprites.js';
import { CHAPTERS, WORLD_LORE, questList } from './lore.js';
import { saveGame, exportSave, importSave, formatPlay, saveInfo } from './save.js';

const small = 'bold 6px "Courier New", monospace';

function bg() {
  rect(0, 0, W, H, '#2a2640');
  for (let y = 0; y < H; y += 8) rect(0, y, W, 1, '#35304f');
}
function promise(make) {
  return new Promise((res) => pushScene(make(res)));
}

// ============ TÍTULO ============
export class TitleScene {
  constructor(cb) {
    this.cb = cb;
    this.t = 0;
    this.i = 0;
    this.busy = false;
    this.info = saveInfo();
    this.opts = [];
    if (this.info) this.opts.push({ id: 'continue', label: 'CONTINUAR' });
    this.opts.push({ id: 'new', label: 'NUEVA PARTIDA' });
    this.opts.push({ id: 'import', label: 'IMPORTAR PARTIDA' });
  }
  enter() {
    Audio.playMusic('title');
  }
  async pick() {
    const o = this.opts[this.i].id;
    this.busy = true;
    Audio.sfx('confirm');
    if (o === 'new' && this.info) {
      const c = await choice(['Sí, empezar', 'No'], { x: 100, y: 118, cancel: true });
      if (c !== 0) {
        this.busy = false;
        return;
      }
    }
    await this.cb[o]();
    this.info = saveInfo();
    this.busy = false;
  }
  update(dt) {
    this.t += dt;
    if (this.busy) return;
    if (Input.pressed('up')) {
      this.i = (this.i + this.opts.length - 1) % this.opts.length;
      Audio.sfx('select');
    }
    if (Input.pressed('down')) {
      this.i = (this.i + 1) % this.opts.length;
      Audio.sfx('select');
    }
    if (Input.pressed('a')) this.pick();
  }
  draw() {
    // cielo nocturno
    for (let y = 0; y < H; y += 4) {
      const k = y / H;
      rect(0, y, W, 4, `rgb(${Math.floor(30 + 90 * k)},${Math.floor(24 + 50 * k)},${Math.floor(70 + 60 * k)})`);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 53) % W, y = (i * 31) % 100;
      if (Math.floor(this.t * 2 + i) % 5 !== 0) rect(x, y, 1, 1, '#ffffff', 0.4 + 0.6 * ((i * 7) % 3) / 3);
    }
    // luna
    rect(118, 18, 14, 14, '#f4efd8');
    rect(116, 20, 18, 10, '#f4efd8');
    rect(121, 21, 4, 4, '#d9d1ae');
    // colinas
    for (let x = 0; x < W; x += 2) {
      const h = 130 + Math.sin(x / 18) * 8 + Math.sin(x / 7) * 2;
      rect(x, h, 2, H - h, '#2f3f6a');
    }
    for (let x = 0; x < W; x += 2) {
      const h = 150 + Math.sin(x / 12 + 2) * 6;
      rect(x, h, 2, H - h, '#1f2a4c');
    }
    // logo
    const bob = Math.sin(this.t * 2) * 1.5;
    text('ÉTERIA', 80, 20 + bob, '#f5b83d', { align: 'center', font: 'bold 24px "Courier New", monospace', shadow: '#5a1d14' });
    text('Pacto de los Ocho Ecos', 80, 48, '#ffffff', { align: 'center', shadow: '#1c1a26' });
    // starters
    ['cindrel', 'nerit', 'brotto'].forEach((sp, i) => {
      const y = 72 + Math.sin(this.t * 3 + i) * 2;
      blit(getCreature(sp), 12 + i * 48, y, 48, 48);
    });
    // menú
    const h = this.opts.length * 12 + 10;
    panel(24, 138, 112, h);
    this.opts.forEach((o, i) => text(o.label, 40, 145 + i * 12, PAL.ink));
    cursor(31, 146 + this.i * 12, PAL.red);
    text('v0.1 · Prototipo Acto I', 80, 182, '#b3a97c', { align: 'center', font: small });
  }
}

// ============ ELEGIR INICIAL ============
const STARTERS = ['cindrel', 'nerit', 'brotto'];
class StarterScene {
  constructor(res) {
    this.res = res;
    this.i = 0;
    this.t = 0;
    this.busy = false;
  }
  async confirm() {
    this.busy = true;
    const sp = STARTERS[this.i];
    await say(`¿Elegir a ${SPECIES[sp].name.toUpperCase()} (${TYPES[SPECIES[sp].type].name})?`, {});
    const c = await choice(['Sí', 'No'], { cancel: true });
    this.busy = false;
    if (c === 0) {
      popScene();
      this.res(sp);
    }
  }
  update(dt) {
    this.t += dt;
    if (this.busy) return;
    if (Input.pressed('left')) {
      this.i = (this.i + 2) % 3;
      Audio.sfx('select');
    }
    if (Input.pressed('right')) {
      this.i = (this.i + 1) % 3;
      Audio.sfx('select');
    }
    if (Input.pressed('a')) this.confirm();
  }
  draw() {
    bg();
    text('ELIGE TU PRIMER ECO', 80, 6, '#f5b83d', { align: 'center' });
    const sp = STARTERS[this.i];
    const s = SPECIES[sp];
    panel(30, 20, 100, 84, 'dark');
    blit(getCreature(sp), 48, 28 + Math.sin(this.t * 4) * 2, 64, 64);
    text(s.name.toUpperCase(), 80, 92, PAL.paper, { align: 'center' });
    STARTERS.forEach((id, i) => {
      const x = 14 + i * 50;
      rect(x - 1, 112, 34, 34, i === this.i ? PAL.gold : PAL.ink);
      rect(x, 113, 32, 32, '#3a3650');
      blit(getCreature(id), x, 113, 32, 32);
    });
    typeBadge(s.type, 69, 106 - 0);
    panel(4, 150, W - 8, 38);
    wrap(s.desc, W - 24).slice(0, 3).forEach((l, i) => text(l, 12, 157 + i * 10, PAL.ink));
    text('◀ ▶ cambiar · A elegir', 80, 138, '#b3a97c', { align: 'center', font: small });
  }
}
export function pickStarter() {
  return promise((res) => new StarterScene(res));
}

// ============ EQUIPO ============
class PartyScene {
  constructor(opts, res) {
    this.o = opts;
    this.res = res;
    this.i = 0;
    this.swap = -1;
    this.msgT = 0;
  }
  async onA() {
    const G = Game.G;
    const m = G.party[this.i];
    const o = this.o;
    if (o.mode === 'item') {
      popScene();
      this.res(this.i);
    } else if (o.mode === 'forced') {
      if (m.hp > 0) {
        popScene();
        this.res(this.i);
      } else {
        Audio.sfx('bump');
        await say(`${monName(m)} no puede combatir.`);
      }
    } else if (o.mode === 'battle') {
      const c = await choice(['Cambiar', 'Resumen', 'Cancelar'], { cancel: true });
      if (c === 0) {
        if (m.hp <= 0) await say(`${monName(m)} no puede combatir.`);
        else if (this.i === o.active) await say(`${monName(m)} ya está en combate.`);
        else {
          popScene();
          this.res(this.i);
        }
      } else if (c === 1) pushScene(new SummaryScene(this.i));
    } else {
      if (this.swap >= 0) {
        const a = G.party[this.swap];
        G.party[this.swap] = G.party[this.i];
        G.party[this.i] = a;
        this.swap = -1;
        Audio.sfx('confirm');
        return;
      }
      const c = await choice(['Resumen', 'Mover', 'Cancelar'], { cancel: true });
      if (c === 0) pushScene(new SummaryScene(this.i));
      else if (c === 1) this.swap = this.i;
    }
  }
  update() {
    const n = Game.G.party.length;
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
      this.onA();
    } else if (Input.pressed('b')) {
      if (this.swap >= 0) {
        this.swap = -1;
        Audio.sfx('back');
      } else if (this.o.mode !== 'forced') {
        Audio.sfx('back');
        popScene();
        this.res(-1);
      }
    }
  }
  draw() {
    bg();
    const titles = { view: 'EQUIPO', battle: 'CAMBIAR DE ECO', forced: 'ELIGE UN ECO', item: this.o.title || 'USAR EN...' };
    text(titles[this.o.mode] || 'EQUIPO', 80, 3, '#f5b83d', { align: 'center' });
    const P = Game.G.party;
    P.forEach((m, i) => {
      const y = 14 + i * 29;
      const sel = i === this.i;
      panel(3, y, W - 6, 28, sel ? 'light' : 'dark');
      const col = sel ? PAL.ink : PAL.paper;
      blit(getCreature(m.sp), 6, y - 2, 32, 32, false, m.hp > 0 ? 1 : 0.4);
      text(monName(m), 40, y + 5, col);
      text('Nv' + m.lv, 118, y + 5, col);
      const p = m.hp / m.stats.hp;
      bar(40, y + 16, 60, p, hpColor(p));
      text(`${m.hp}/${m.stats.hp}`, 104, y + 14, col, { font: small });
      if (m.hp <= 0) text('KO', 138, y + 14, PAL.red, { font: small });
      else if (m.status) text(STATUS[m.status].name, 138, y + 14, STATUS[m.status].color, { font: small });
      if (this.swap === i) text('<>', 28, y + 18, PAL.red);
      if (this.o.mode === 'battle' && i === this.o.active) text('★', 148, y + 5, PAL.gold);
      if (sel) cursor(0, y + 10, PAL.red);
    });
    text(this.swap >= 0 ? 'Elige con quién cambiar' : 'A: opciones · B: volver', 80, H - 9, '#b3a97c', { align: 'center', font: small });
  }
}
export function openParty(opts) {
  return promise((res) => new PartyScene(opts, res));
}

// ============ RESUMEN ============
class SummaryScene {
  constructor(i) {
    this.i = i;
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const n = Game.G.party.length;
    if (Input.pressed('left') || Input.pressed('up')) {
      this.i = (this.i + n - 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('right') || Input.pressed('down')) {
      this.i = (this.i + 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('b') || Input.pressed('a')) {
      Audio.sfx('back');
      popScene();
    }
  }
  draw() {
    bg();
    const m = Game.G.party[this.i];
    const s = SPECIES[m.sp];
    panel(3, 3, W - 6, 66, 'dark');
    blit(getCreature(m.sp), 8, 6 + Math.sin(this.t * 3), 56, 56);
    text(monName(m), 70, 8, PAL.paper);
    text('Nv ' + m.lv, 70, 19, PAL.gold);
    typeBadge(s.type, 70, 31);
    if (m.status) text(STATUS[m.status].long, 98, 31, STATUS[m.status].color, { font: small });
    const need = expForLevel(m.lv + 1) - m.exp;
    text(`#${String(s.num).padStart(3, '0')} · EXP ${m.exp}`, 70, 43, '#b3a97c', { font: small });
    text(`Próx. nivel: ${need}`, 70, 51, '#b3a97c', { font: small });
    const p = m.hp / m.stats.hp;
    bar(70, 59, 80, p, hpColor(p));
    panel(3, 72, W - 6, 36, 'light');
    text(`PS  ${m.hp}/${m.stats.hp}`, 10, 78, PAL.ink);
    text(`ATK ${m.stats.atk}`, 84, 78, PAL.ink);
    text(`DEF ${m.stats.def}`, 10, 90, PAL.ink);
    text(`VEL ${m.stats.spe}`, 84, 90, PAL.ink);
    panel(3, 110, W - 6, 62, 'light');
    m.moves.forEach((mv, i) => {
      const d = MOVES[mv.id];
      const y = 116 + i * 13;
      typeBadge(d.type, 8, y);
      text(d.name, 33, y, PAL.ink);
      text(`${mv.pp}/${d.pp}`, 118, y, PAL.ink2, { font: small });
    });
    text('◀ ▶ cambiar · B volver', 80, H - 12, '#b3a97c', { align: 'center', font: small });
  }
}

// ============ MOCHILA ============
class BagScene {
  constructor(opts, res) {
    this.o = opts;
    this.res = res;
    this.i = 0;
    this.scroll = 0;
  }
  list() {
    return Object.keys(Game.G.bag).filter((k) => ITEMS[k]);
  }
  async onA() {
    const ids = this.list();
    const id = ids[this.i];
    if (!id) return;
    const it = ITEMS[id];
    if (this.o.battle) {
      if (['heal', 'cure', 'revive', 'sigil'].includes(it.kind)) {
        popScene();
        this.res(id);
      } else await say('No se puede usar en combate.');
      return;
    }
    if (['heal', 'cure', 'revive'].includes(it.kind)) {
      const idx = await openParty({ mode: 'item', title: 'USAR ' + it.name.toUpperCase() });
      if (idx >= 0) {
        const r = applyItem(Game.G.party[idx], id);
        if (r.ok) {
          takeItem(Game.G.bag, id);
          Audio.sfx(r.sfx || 'heal');
        }
        await say(r.msg);
        if (this.i >= this.list().length) this.i = Math.max(0, this.list().length - 1);
      }
    } else if (it.kind === 'sigil') await say('Los Sigilos se usan en combate contra Ecos salvajes.');
    else await say(it.desc);
  }
  update() {
    const n = this.list().length;
    if (n) {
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
        this.onA();
      }
    }
    if (Input.pressed('b')) {
      Audio.sfx('back');
      popScene();
      this.res(null);
    }
    if (this.i < this.scroll) this.scroll = this.i;
    if (this.i >= this.scroll + 9) this.scroll = this.i - 8;
  }
  draw() {
    bg();
    text('MOCHILA', 80, 3, '#f5b83d', { align: 'center' });
    const ids = this.list();
    panel(3, 14, W - 6, 124, 'light');
    if (!ids.length) text('Vacía', 80, 70, PAL.ink2, { align: 'center' });
    ids.slice(this.scroll, this.scroll + 9).forEach((id, k) => {
      const y = 20 + k * 13;
      text(ITEMS[id].name, 18, y, PAL.ink);
      text('x' + Game.G.bag[id], 134, y, PAL.ink);
      if (this.scroll + k === this.i) cursor(8, y + 1, PAL.red);
    });
    panel(3, 140, W - 6, 36, 'dark');
    const id = ids[this.i];
    if (id) wrap(ITEMS[id].desc, W - 24).slice(0, 3).forEach((l, i) => text(l, 10, 146 + i * 10, PAL.paper));
    text(`$${Game.G.money}`, 156, 180, PAL.gold, { align: 'right' });
    text('A usar · B volver', 6, 180, '#b3a97c', { font: small });
  }
}
export function openBag(opts = {}) {
  return promise((res) => new BagScene(opts, res));
}

// ============ DIARIO / ECO-DEX ============
class JournalScene {
  constructor() {
    this.tab = 0;
    this.i = 0;
    this.scroll = 0;
    this.detail = null;
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const sp = Object.keys(SPECIES);
    if (this.detail) {
      if (Input.pressed('a') || Input.pressed('b')) {
        Audio.sfx('back');
        this.detail = null;
      }
      return;
    }
    if (Input.pressed('left')) {
      this.tab = (this.tab + 2) % 3;
      this.i = 0;
      this.scroll = 0;
      Audio.sfx('select');
    }
    if (Input.pressed('right')) {
      this.tab = (this.tab + 1) % 3;
      this.i = 0;
      this.scroll = 0;
      Audio.sfx('select');
    }
    const n = this.tab === 0 ? sp.length : 99;
    if (Input.pressed('up')) {
      this.i = Math.max(0, this.i - 1);
      Audio.sfx('select');
    }
    if (Input.pressed('down')) {
      this.i = Math.min(n - 1, this.i + 1);
      Audio.sfx('select');
    }
    if (this.tab === 0) {
      if (this.i < this.scroll) this.scroll = this.i;
      if (this.i >= this.scroll + 11) this.scroll = this.i - 10;
      if (Input.pressed('a') && Game.G.dex.seen[sp[this.i]]) {
        Audio.sfx('confirm');
        this.detail = sp[this.i];
      }
    } else this.scroll = this.i;
    if (Input.pressed('b')) {
      Audio.sfx('back');
      popScene();
    }
  }
  draw() {
    bg();
    const G = Game.G;
    ['ECO-DEX', 'MISIONES', 'HISTORIA'].forEach((n, i) => {
      text(n, 28 + i * 52, 3, i === this.tab ? '#f5b83d' : '#7a7498', { align: 'center' });
    });
    rect(2, 13, W - 4, 1, '#f5b83d');
    if (this.tab === 0) this.drawDex(G);
    else if (this.tab === 1) this.drawQuests(G);
    else this.drawStory();
    if (this.detail) this.drawDetail(G);
    text('◀ ▶ pestaña · B volver', 80, H - 9, '#b3a97c', { align: 'center', font: small });
  }
  drawDex(G) {
    const sp = Object.keys(SPECIES);
    const seen = Object.keys(G.dex.seen).length, caught = Object.keys(G.dex.caught).length;
    text(`Vistos ${seen}  Sellados ${caught}  / ${sp.length}`, 80, 17, PAL.paper, { align: 'center', font: small });
    panel(3, 26, W - 6, 148, 'light');
    sp.slice(this.scroll, this.scroll + 11).forEach((id, k) => {
      const y = 32 + k * 13;
      const s = SPECIES[id];
      const known = G.dex.seen[id];
      text(String(s.num).padStart(3, '0'), 12, y, PAL.ink2);
      text(known ? s.name.toUpperCase() : '???????', 34, y, PAL.ink);
      if (G.dex.caught[id]) drawMatrix(['.aaa.', 'aaaaa', 'aaaaa', 'aaaaa', '.aaa.'], 140, y + 1, { a: PAL.red });
      if (this.scroll + k === this.i) cursor(4, y + 1, PAL.red);
    });
  }
  drawDetail(G) {
    const s = SPECIES[this.detail];
    panel(10, 24, W - 20, 140, 'dark');
    rect(18, 32, 64, 64, '#3a3650');
    blit(getCreature(this.detail), 18, 32 + Math.sin(this.t * 3), 64, 64);
    text(`#${String(s.num).padStart(3, '0')}`, 88, 34, '#b3a97c');
    text(s.name.toUpperCase(), 88, 46, PAL.paper);
    typeBadge(s.type, 88, 58);
    text(G.dex.caught[this.detail] ? 'Sellado' : 'Visto', 88, 70, G.dex.caught[this.detail] ? PAL.gold : '#b3a97c', { font: small });
    wrap(s.desc, W - 40).forEach((l, i) => text(l, 18, 104 + i * 10, PAL.paper));
    const base = s.base;
    text(`PS${base[0]} AT${base[1]} DF${base[2]} VL${base[3]}`, 18, 146, '#b3a97c', { font: small });
  }
  drawQuests(G) {
    const q = questList(G);
    let y = 20;
    q.forEach((e) => {
      const lines = wrap(e.desc, W - 28);
      const h = 18 + lines.length * 9;
      panel(3, y, W - 6, h, e.done ? 'dark' : 'light');
      text((e.done ? '✔ ' : e.side ? '◆ ' : '▶ ') + e.name, 10, y + 5, e.done ? '#9ad08a' : PAL.ink);
      lines.forEach((l, i) => text(l, 10, y + 15 + i * 9, e.done ? PAL.paper : PAL.ink2, { font: small }));
      y += h + 3;
    });
  }
  drawStory() {
    const lines = [];
    WORLD_LORE.forEach((p) => {
      wrap(p, W - 20).forEach((l) => lines.push({ l, c: PAL.paper }));
      lines.push({ l: '', c: PAL.paper });
    });
    CHAPTERS.forEach((c) => {
      lines.push({ l: `CAP. ${c.n}: ${c.title.toUpperCase()}`, c: '#f5b83d' });
      lines.push({ l: c.guardian + (c.ready ? ' ★' : ''), c: '#9ad8e8' });
      wrap(c.text, W - 20).forEach((l) => lines.push({ l, c: PAL.paper }));
      lines.push({ l: '', c: PAL.paper });
    });
    const vis = 15;
    const start = Math.min(this.scroll, Math.max(0, lines.length - vis));
    panel(3, 16, W - 6, 158, 'dark');
    lines.slice(start, start + vis).forEach((ln, i) => text(ln.l, 10, 22 + i * 10, ln.c, { font: small.replace('6px', '7px') }));
    text(`↑↓ ${start + 1}/${lines.length}`, 150, 164, '#b3a97c', { align: 'right', font: small });
  }
}

// ============ TIENDA ============
class ShopScene {
  constructor(list, res) {
    this.list = list;
    this.res = res;
    this.mode = 0; // 0 comprar 1 vender
    this.i = 0;
    this.msg = '';
  }
  items() {
    return this.mode === 0 ? this.list : Object.keys(Game.G.bag).filter((k) => ITEMS[k] && ITEMS[k].price);
  }
  update() {
    const its = this.items();
    if (Input.pressed('left') || Input.pressed('right')) {
      this.mode = 1 - this.mode;
      this.i = 0;
      this.msg = '';
      Audio.sfx('select');
    }
    if (its.length) {
      if (Input.pressed('up')) {
        this.i = (this.i + its.length - 1) % its.length;
        Audio.sfx('select');
      }
      if (Input.pressed('down')) {
        this.i = (this.i + 1) % its.length;
        Audio.sfx('select');
      }
      if (Input.pressed('a')) {
        const G = Game.G;
        const id = its[this.i];
        if (this.mode === 0) {
          if (G.money >= ITEMS[id].price) {
            G.money -= ITEMS[id].price;
            addItem(G.bag, id);
            Audio.sfx('buy');
            this.msg = `Compraste ${ITEMS[id].name}.`;
          } else {
            Audio.sfx('bump');
            this.msg = 'No te alcanza el dinero.';
          }
        } else {
          takeItem(G.bag, id);
          G.money += Math.floor(ITEMS[id].price / 2);
          Audio.sfx('buy');
          this.msg = `Vendiste ${ITEMS[id].name}.`;
          if (this.i >= this.items().length) this.i = Math.max(0, this.items().length - 1);
        }
      }
    }
    if (Input.pressed('b')) {
      Audio.sfx('back');
      popScene();
      this.res();
    }
  }
  draw() {
    bg();
    text('EMPORIO BROTE', 80, 3, '#f5b83d', { align: 'center' });
    text('COMPRAR', 40, 16, this.mode === 0 ? PAL.gold : '#7a7498', { align: 'center' });
    text('VENDER', 120, 16, this.mode === 1 ? PAL.gold : '#7a7498', { align: 'center' });
    panel(3, 28, W - 6, 100, 'light');
    const its = this.items();
    if (!its.length) text('Nada que vender', 80, 70, PAL.ink2, { align: 'center' });
    its.forEach((id, k) => {
      const y = 34 + k * 13;
      text(ITEMS[id].name, 18, y, PAL.ink);
      const price = this.mode === 0 ? ITEMS[id].price : Math.floor(ITEMS[id].price / 2);
      text(`$${price}`, 150, y, PAL.ink, { align: 'right' });
      if (k === this.i) cursor(8, y + 1, PAL.red);
    });
    panel(3, 130, W - 6, 36, 'dark');
    const id = its[this.i];
    if (id) wrap(ITEMS[id].desc + (Game.G.bag[id] ? ` (Tienes ${Game.G.bag[id]})` : ''), W - 24).slice(0, 3).forEach((l, i) => text(l, 10, 136 + i * 10, PAL.paper));
    text(this.msg, 80, 170, '#9ad08a', { align: 'center', font: small });
    text(`Dinero: $${Game.G.money}`, 80, 180, PAL.gold, { align: 'center' });
  }
}
export function openShop(list) {
  return promise((res) => new ShopScene(list, res));
}

// ============ EVOLUCIÓN ============
class EvolutionScene {
  constructor(mon, to, res) {
    this.mon = mon;
    this.to = to;
    this.res = res;
    this.frameSp = mon.sp;
    this.mode = 'front';
    this.msg = `¿Qué? ¡${monName(mon)} está evolucionando!`;
    this.t = 0;
  }
  enter() {
    this.run();
  }
  async run() {
    Audio.playMusic('shrine');
    await wait(1.4);
    Audio.sfx('evolve');
    let d = 0.28;
    for (let i = 0; i < 14; i++) {
      this.mode = i % 2 ? 'front' : 'white';
      this.frameSp = i % 2 ? this.mon.sp : this.to;
      await wait(d);
      d = Math.max(0.06, d * 0.88);
    }
    const oldName = monName(this.mon);
    evolve(this.mon, this.to);
    this.frameSp = this.to;
    this.mode = 'front';
    Audio.sfx('levelup');
    this.msg = `¡${oldName} evolucionó a ${SPECIES[this.to].name.toUpperCase()}!`;
    await wait(2);
    popScene();
    this.res();
  }
  update(dt) {
    this.t += dt;
  }
  draw() {
    rect(0, 0, W, H, '#14121c');
    for (let i = 0; i < 30; i++) {
      const a = this.t * 2 + i;
      rect(80 + Math.cos(a) * (20 + ((i * 13) % 50)), 70 + Math.sin(a * 1.3) * (20 + ((i * 7) % 40)), 1, 1, '#f5b83d');
    }
    blit(getCreature(this.frameSp, this.mode), 32, 22, 96, 96);
    panel(4, H - 50, W - 8, 46);
    wrap(this.msg, W - 28).forEach((l, i) => text(l, 12, H - 42 + i * 11, PAL.ink));
  }
}
export function playEvolution(mon, to) {
  return promise((res) => new EvolutionScene(mon, to, res));
}

// ============ OPCIONES ============
export async function optionsMenu() {
  let start = 0;
  for (;;) {
    const G = Game.G;
    const i = await choice(
      [`Sonido: ${Game.status.muted ? 'NO' : 'SÍ'}`, 'Exportar partida', 'Importar partida', 'Pausar juego', 'Volver'],
      { x: 20, y: 40, cancel: true, start }
    );
    if (i < 0 || i === 4) return;
    start = i;
    if (i === 0) setMute(!Game.status.muted);
    else if (i === 1) {
      if (Game.overworld) Game.overworld.snapshot();
      const txt = exportSave(G);
      if (Game.ui.openExport) Game.ui.openExport(txt);
      else await say('Exportación no disponible.');
    } else if (i === 2) {
      if (Game.ui.openImport) {
        Game.ui.openImport((txt) => {
          const g = importSave(txt);
          if (!g) return false;
          Game.onLoadGame(g);
          return true;
        });
        return;
      }
    } else if (i === 3) {
      setPause(true);
      return;
    }
  }
}

// ============ MENÚ PRINCIPAL ============
class MainMenu {
  constructor(res) {
    this.res = res;
    this.transparent = true;
    this.i = 0;
    this.busy = false;
    this.items = ['EQUIPO', 'MOCHILA', 'DIARIO', 'GUARDAR', 'OPCIONES', 'CERRAR'];
  }
  async pick() {
    this.busy = true;
    const G = Game.G;
    switch (this.items[this.i]) {
      case 'EQUIPO':
        await openParty({ mode: 'view' });
        break;
      case 'MOCHILA':
        await openBag({ battle: false });
        break;
      case 'DIARIO':
        await promise((res) => {
          const s = new JournalScene();
          const ex = s.exit;
          s.exit = () => {
            if (ex) ex.call(s);
            res();
          };
          return s;
        });
        break;
      case 'GUARDAR': {
        const c = await choice(['Guardar', 'Cancelar'], { x: 90, y: 90, cancel: true });
        if (c === 0) {
          if (Game.overworld) Game.overworld.snapshot();
          const ok = saveGame(G);
          Audio.sfx(ok ? 'save' : 'bump');
          await say(ok ? '¡Partida guardada!' : 'No se pudo guardar. Usa EXPORTAR en Opciones.');
        }
        break;
      }
      case 'OPCIONES':
        await optionsMenu();
        break;
      default:
        popScene();
        this.res();
        return;
    }
    this.busy = false;
  }
  update() {
    if (this.busy) return;
    const n = this.items.length;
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
      this.pick();
    } else if (Input.pressed('b') || Input.pressed('menu')) {
      Audio.sfx('back');
      popScene();
      this.res();
    }
  }
  draw() {
    const G = Game.G;
    panel(88, 4, 68, this.items.length * 12 + 10);
    this.items.forEach((o, i) => text(o, 104, 11 + i * 12, PAL.ink));
    cursor(94, 12 + this.i * 12, PAL.red);
    panel(4, 4, 80, 50);
    text(G.player.name, 12, 10, PAL.ink);
    text('$' + G.money, 12, 21, PAL.ink);
    text('Tiempo ' + formatPlay(G.play), 12, 32, PAL.ink);
    text(`Dex ${Object.keys(G.dex.caught).length}/${Object.keys(SPECIES).length}`, 12, 43, PAL.ink);
  }
}
export function openMainMenu() {
  return promise((res) => new MainMenu(res));
}
