// overworld.js — Exploración: mapa, jugador, NPCs, entrenadores, encuentros, warps y guiones.
import { W, H, TILE, rect, clear, text, panel, blit, PAL, drawMatrix } from './renderer.js';
import { Input, Game, say, choice, wait, fadeTo, battleFlash } from './engine.js';
import * as Audio from './audio.js';
import { MAPS } from './maps_act1.js';
import { getTile, isSolidTile, isGrassTile } from './tiles.js';
import { getChar, ICONS } from './sprites.js';
import { makeMonster, healFull, evolutionTarget } from './monsters.js';
import { ITEMS, addItem, takeItem } from './items.js';
import { startBattle } from './battle.js';
import { openMainMenu, openShop, pickStarter, playEvolution } from './menus.js';

const STEP = 0.19;
const DX = [0, -1, 1, 0];
const DY = [1, 0, 0, -1];
const OPP = [3, 2, 1, 0];
const ABORT = { abort: true };

export class Overworld {
  constructor() {
    this.map = null;
    this.mapId = null;
    this.tiles = [];
    this.npcs = [];
    this.p = { x: 0, y: 0, ox: 0, oy: 0, dir: 0, moving: false, walkT: 0, moveT: 0, look: 'hero' };
    this.busy = false;
    this.turnT = 0;
    this.lastDir = null;
    this.t = 0;
    this.bubble = null;
    this.banner = null;
    this.bumpT = 0;
    this.api = this.makeApi();
  }

  get G() {
    return Game.G;
  }

  enter() {
    Audio.playMusic(this.map.music);
  }

  loadFromState() {
    const pl = this.G.player;
    const id = MAPS[pl.map] ? pl.map : 'aldea';
    this.load(id, pl.x, pl.y, pl.dir);
  }

  load(mapId, x, y, dir) {
    const m = MAPS[mapId];
    this.map = m;
    this.mapId = mapId;
    this.tiles = m.rows.map((r) => r.split(''));
    this.h = this.tiles.length;
    this.w = Math.max(...this.tiles.map((r) => r.length));
    this.tiles.forEach((r) => {
      while (r.length < this.w) r.push('.');
    });
    this.npcs = (m.npcs || []).map((n) => ({ ...n, home: n.dir, ox: 0, oy: 0, moving: false, walkT: 0, moveT: 0 }));
    const p = this.p;
    p.x = x;
    p.y = y;
    p.dir = dir;
    p.ox = p.oy = 0;
    p.moving = false;
    this.banner = { text: m.name, t: 0 };
    this.G.player.map = mapId;
    Audio.playMusic(m.music);
  }

  snapshot() {
    const pl = this.G.player;
    pl.map = this.mapId;
    pl.x = this.p.x;
    pl.y = this.p.y;
    pl.dir = this.p.dir;
  }

  // ---------- helpers de mapa ----------
  visible(n) {
    const G = this.G;
    return (!n.showIf || n.showIf(G)) && !G.flags['gone_' + n.id];
  }
  npcAt(x, y) {
    return this.npcs.find((n) => this.visible(n) && n.x === x && n.y === y);
  }
  tileAt(x, y) {
    if (y < 0 || y >= this.h || x < 0 || x >= this.w) return null;
    return this.tiles[y][x];
  }
  solidAt(x, y) {
    const t = this.tileAt(x, y);
    if (t === null) return true;
    return isSolidTile(t) || !!this.npcAt(x, y);
  }
  itemAt(x, y) {
    return (this.map.items || []).find((i) => i.x === x && i.y === y && !this.G.flags['item_' + i.id]);
  }

  // ---------- movimiento ----------
  startMove(ent, dir) {
    ent.dir = dir;
    ent.sx = -DX[dir] * TILE;
    ent.sy = -DY[dir] * TILE;
    ent.x += DX[dir];
    ent.y += DY[dir];
    ent.ox = ent.sx;
    ent.oy = ent.sy;
    ent.moving = true;
    ent.moveT = 0;
  }
  moveEnt(ent, dir) {
    return new Promise((res) => {
      this.startMove(ent, dir);
      ent.arrive = res;
    });
  }
  updateEnt(ent, dt) {
    if (!ent.moving) return;
    ent.walkT += dt;
    ent.moveT += dt;
    const k = Math.min(1, ent.moveT / STEP);
    ent.ox = ent.sx * (1 - k);
    ent.oy = ent.sy * (1 - k);
    if (k >= 1) {
      ent.ox = ent.oy = 0;
      ent.moving = false;
      const a = ent.arrive;
      ent.arrive = null;
      if (ent === this.p) this.onStep();
      if (a) a();
    }
  }

  async run(fn) {
    if (this.busy) return;
    this.busy = true;
    Input.queue.length = 0;
    try {
      await fn();
    } catch (e) {
      if (e !== ABORT) console.error(e);
    } finally {
      this.busy = false;
      Input.queue.length = 0;
    }
  }

  heldDir() {
    const names = ['down', 'left', 'right', 'up'];
    names.forEach((n, i) => {
      if (Input.pressed(n)) this.lastDir = i;
    });
    if (this.lastDir !== null && Input.isDown(names[this.lastDir])) return this.lastDir;
    for (let i = 0; i < 4; i++) if (Input.isDown(names[i])) return i;
    this.lastDir = null;
    return null;
  }

  update(dt) {
    this.t += dt;
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > 2.4) this.banner = null;
    }
    if (this.bubble) {
      this.bubble.t += dt;
      if (this.bubble.t > 0.8) this.bubble = null;
    }
    this.updateEnt(this.p, dt);
    this.npcs.forEach((n) => this.updateEnt(n, dt));
    if (this.bumpT > 0) this.bumpT -= dt;
    if (this.busy || this.p.moving) return;

    if (Input.pressed('menu')) {
      this.run(async () => {
        Audio.sfx('confirm');
        await openMainMenu();
        Audio.playMusic(this.map.music);
      });
      return;
    }
    if (Input.pressed('a')) {
      this.run(() => this.interact());
      return;
    }
    const d = this.heldDir();
    if (d === null) {
      this.turnT = 0;
      return;
    }
    const p = this.p;
    if (p.dir !== d) {
      p.dir = d;
      this.turnT = 0.09;
    }
    if (this.turnT > 0) {
      this.turnT -= dt;
      return;
    }
    const nx = p.x + DX[d], ny = p.y + DY[d];
    if (this.solidAt(nx, ny)) {
      if (this.bumpT <= 0) {
        Audio.sfx('bump');
        this.bumpT = 0.3;
      }
      return;
    }
    this.startMove(p, d);
  }

  // ---------- eventos al pisar ----------
  onStep() {
    if (this.busy) return;
    const G = this.G, p = this.p;
    G.steps++;
    const w = (this.map.warps || []).find((q) => q.x === p.x && q.y === p.y);
    if (w) {
      if (w.needFlag && !G.flags[w.needFlag]) {
        this.run(async () => {
          Audio.sfx('bump');
          await say(w.deny);
          await this.walk('player', OPP[w.dir], 1);
        });
        return;
      }
      if (w.script) this.run(() => w.script(this.api));
      else this.run(() => this.doWarp(w));
      return;
    }
    const it = this.itemAt(p.x, p.y);
    if (it) {
      this.run(async () => {
        G.flags['item_' + it.id] = 1;
        await this.api.giveItem(it.item, it.n, true);
        if (it.item === 'medallon') await say('(Devuélvelo a Mara, en Aldea Brote.)');
      });
      return;
    }
    if (this.checkTrainers()) return;
    const t = this.tileAt(p.x, p.y);
    if (this.map.encounters && isGrassTile(t) && Math.random() < 0.13 && G.party.some((m) => m.hp > 0)) {
      this.run(() => this.wildEncounter());
    }
  }

  async doWarp(w) {
    Audio.sfx('door');
    await fadeTo(1, 0.18);
    this.load(w.to, w.tx, w.ty, w.dir);
    await wait(0.05);
    await fadeTo(0, 0.18);
  }

  checkTrainers() {
    const p = this.p;
    for (const n of this.npcs) {
      if (!n.trainer || !this.visible(n) || this.G.flags['defeated_' + n.id]) continue;
      for (let d = 1; d <= n.trainer.sight; d++) {
        const x = n.x + DX[n.dir] * d, y = n.y + DY[n.dir] * d;
        if (this.tileAt(x, y) === null || isSolidTile(this.tileAt(x, y))) break;
        if (this.npcAt(x, y)) break;
        if (x === p.x && y === p.y) {
          this.run(() => this.trainerFight(n, true));
          return true;
        }
      }
    }
    return false;
  }

  // ---------- interacción ----------
  async interact() {
    const p = this.p;
    let fx = p.x + DX[p.dir], fy = p.y + DY[p.dir];
    const sign = (this.map.signs || {})[`${fx},${fy}`];
    if (sign) {
      Audio.sfx('select');
      await say(sign);
      return;
    }
    let n = this.npcAt(fx, fy);
    if (!n && this.tileAt(fx, fy) === 'c') n = this.npcAt(fx + DX[p.dir], fy + DY[p.dir]);
    if (!n) return;
    n.dir = OPP[p.dir];
    Audio.sfx('select');
    if (n.trainer) {
      if (this.G.flags['defeated_' + n.id]) {
        if (n.trainer.after) await say(n.trainer.after);
      } else await this.trainerFight(n, false);
    } else if (n.talk) await n.talk(this.api, n);
    n.dir = n.home;
  }

  async trainerFight(npc, sight) {
    const t = npc.trainer;
    const p = this.p;
    if (sight) {
      Audio.playMusic('trainer');
      Audio.sfx('encounter');
      this.bubble = { npc, t: 0 };
      await wait(0.8);
      let guard = 0;
      while (Math.abs(npc.x - p.x) + Math.abs(npc.y - p.y) > 1 && guard++ < 12) await this.moveEnt(npc, npc.dir);
      p.dir = OPP[npc.dir];
    }
    await say(t.intro);
    await this.api.trainerBattle({ id: npc.id, name: t.name, look: npc.look, team: t.team, reward: t.reward, win: t.win });
    if (t.vanish) {
      this.G.flags['gone_' + npc.id] = 1;
    }
    npc.dir = npc.home;
  }

  // ---------- batallas ----------
  async wildEncounter() {
    const list = this.map.encounters;
    const total = list.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    let pick = list[0];
    for (const e of list) {
      r -= e.w;
      if (r <= 0) {
        pick = e;
        break;
      }
    }
    const lv = pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1));
    const mon = makeMonster(pick.sp, lv);
    await battleFlash();
    const res = await startBattle({ kind: 'wild', foes: [mon], returnMusic: this.map.music });
    await this.afterBattle(res);
  }

  async afterBattle(res) {
    if (res.result === 'lose') {
      await this.whiteout();
      throw ABORT;
    }
    await fadeTo(0, 0.3);
    for (const mon of this.G.party) {
      const to = evolutionTarget(mon);
      if (to && mon.hp > 0) {
        await playEvolution(mon, to);
        this.G.dex.seen[to] = 1;
        this.G.dex.caught[to] = 1;
      }
    }
    Audio.playMusic(this.map.music);
  }

  async whiteout() {
    const G = this.G;
    await fadeTo(1, 0.2);
    G.money = Math.floor(G.money / 2);
    G.party.forEach(healFull);
    const h = G.lastHeal;
    this.load(h.map, h.x, h.y, h.dir);
    await fadeTo(0, 0.4);
    await say(['...', 'Despiertas en el Santuario. La Enfermera cuidó de tus Ecos.', 'Perdiste la mitad de tu dinero en la huida.']);
  }

  // ---------- API de guiones ----------
  makeApi() {
    const self = this;
    return {
      get G() {
        return Game.G;
      },
      say,
      choice,
      sfx: Audio.sfx,
      flag: (k) => Game.G.flags[k],
      setFlag: (k, v = 1) => {
        Game.G.flags[k] = v;
      },
      hasItem: (id) => !!Game.G.bag[id],
      removeItem: (id) => takeItem(Game.G.bag, id),
      async giveItem(id, n = 1, found) {
        addItem(Game.G.bag, id, n);
        Audio.sfx('item');
        const name = ITEMS[id].name;
        await say(found ? `¡Encontraste ${n > 1 ? n + ' ' : ''}${name}!` : `¡Obtuviste ${n > 1 ? n + ' ' : ''}${name}!`);
      },
      async giveMoney(n) {
        Game.G.money += n;
        Audio.sfx('buy');
        await say(`¡Recibiste $${n}!`);
      },
      giveMon(sp, lv) {
        const G = Game.G;
        const m = makeMonster(sp, lv);
        G.dex.seen[sp] = 1;
        G.dex.caught[sp] = 1;
        if (G.party.length < 6) G.party.push(m);
        else G.box.push(m);
        Audio.sfx('levelup');
        return m;
      },
      pickStarter,
      async healParty(fancy) {
        if (fancy) {
          await fadeTo(0.8, 0.3, '#ffffff');
          Audio.sfx('heal');
          await wait(0.9);
          Game.G.party.forEach(healFull);
          await fadeTo(0, 0.3);
        } else {
          Audio.sfx('heal');
          Game.G.party.forEach(healFull);
        }
      },
      shop: async (list) => {
        await openShop(list);
      },
      trainerBattle: async (def) => {
        const G = Game.G;
        const team = def.team.map((x) => makeMonster(x.sp, x.lv));
        await battleFlash();
        const res = await startBattle({
          kind: 'trainer', foes: team, returnMusic: self.map.music,
          trainer: { name: def.name, look: def.look, win: def.win, lose: def.lose, reward: def.reward },
        });
        if (res.result === 'lose') {
          if (def.canLose) {
            G.party.forEach(healFull);
            await fadeTo(0, 0.3);
            Audio.playMusic(self.map.music);
            return 'lose';
          }
          await self.whiteout();
          throw ABORT;
        }
        if (def.id) G.flags['defeated_' + def.id] = 1;
        await self.afterBattle(res);
        return 'win';
      },
      async walk(who, dir, n = 1) {
        const ent = who === 'player' ? self.p : who;
        for (let i = 0; i < n; i++) {
          if (self.solidAt(ent.x + DX[dir], ent.y + DY[dir])) break;
          await self.moveEnt(ent, dir);
        }
      },
      async warp(map, x, y, dir) {
        await self.doWarp({ to: map, tx: x, ty: y, dir });
      },
    };
  }

  // ---------- dibujo ----------
  draw() {
    clear('#000');
    const p = this.p;
    const mw = this.w * TILE, mh = this.h * TILE;
    const ppx = p.x * TILE + p.ox, ppy = p.y * TILE + p.oy;
    let cx = mw <= W ? -(W - mw) / 2 : Math.max(0, Math.min(mw - W, ppx + 8 - W / 2));
    let cy = mh <= H ? -(H - mh) / 2 : Math.max(0, Math.min(mh - H, ppy + 8 - H / 2));
    cx = Math.round(cx);
    cy = Math.round(cy);
    const x0 = Math.max(0, Math.floor(cx / TILE)), x1 = Math.min(this.w - 1, Math.floor((cx + W) / TILE));
    const y0 = Math.max(0, Math.floor(cy / TILE)), y1 = Math.min(this.h - 1, Math.floor((cy + H) / TILE));
    const wf = Math.floor(this.t * 1.5) % 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) blit(getTile(this.tiles[y][x], wf), x * TILE - cx, y * TILE - cy);
    // objetos en el suelo
    for (const it of this.map.items || []) {
      if (this.G.flags['item_' + it.id]) continue;
      const bob = Math.sin(this.t * 4 + it.x) * 1;
      const ic = it.item === 'medallon' ? ICONS.medal : it.item === 'sigilo' ? ICONS.sigil : ICONS.potion;
      drawMatrix(ic.rows, it.x * TILE - cx + 4, it.y * TILE - cy + 4 + bob, ic.pal);
      if (Math.floor(this.t * 3) % 2) rect(it.x * TILE - cx + 12, it.y * TILE - cy + 2, 1, 1, '#fff');
    }
    // entidades ordenadas por Y
    const ents = this.npcs.filter((n) => this.visible(n)).map((n) => ({ e: n, y: n.y * TILE + n.oy }));
    ents.push({ e: p, y: ppy });
    ents.sort((a, b) => a.y - b.y);
    for (const { e } of ents) {
      const frame = e.moving ? Math.floor(e.walkT * 8) % 4 : 0;
      const img = getChar(e.look, e.dir, frame);
      const bounce = e.moving && frame % 2 ? -1 : 0;
      blit(img, e.x * TILE + e.ox - cx, e.y * TILE + e.oy - cy - 2 + bounce);
    }
    if (this.bubble) {
      const n = this.bubble.npc;
      const bx = n.x * TILE - cx + 5, by = n.y * TILE - cy - 14 - Math.min(2, this.bubble.t * 10);
      rect(bx - 1, by - 1, 8, 11, PAL.ink);
      rect(bx, by, 6, 9, '#fff');
      rect(bx + 2, by + 1, 2, 5, PAL.red);
      rect(bx + 2, by + 7, 2, 1, PAL.red);
    }
    // nombre de zona
    if (this.banner) {
      const k = this.banner.t;
      const y = k < 0.3 ? -22 + (k / 0.3) * 26 : k > 2.1 ? 4 - ((k - 2.1) / 0.3) * 26 : 4;
      panel(30, y, 100, 16, 'dark');
      text(this.banner.text, 80, y + 5, PAL.paper, { align: 'center' });
    }
  }
}
