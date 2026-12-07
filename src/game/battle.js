// battle.js — Combate por turnos completo + Sellado de Vínculo (captura rítmica).
import { W, H, rect, text, panel, bar, hpColor, cursor, blit, wrap, PAL, typeBadge, drawMatrix } from './renderer.js';
import { Input, Game, pushScene, popScene, choice, fadeTo } from './engine.js';
import * as Audio from './audio.js';
import {
  SPECIES, MOVES, TYPES, STATUS, monName, calcDamage, stageMult, gainExp, makeMove, typeEffect, expForLevel,
} from './monsters.js';
import { ITEMS, takeItem, applyItem } from './items.js';
import { getCreature, getChar } from './sprites.js';
import { openBag, openParty } from './menus.js';

MOVES.forcejeo = { name: 'Forcejeo', type: 'comun', pow: 35, acc: 100, pp: 1, recoil: 0.25 };

const FOE_C = { x: 112, y: 48 };
const PLY_C = { x: 40, y: 90 };
const small = 'bold 6px "Courier New", monospace';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STAT_NAMES = { atk: 'El Ataque', def: 'La Defensa', spe: 'La Velocidad' };
const STATUS_MSG = {
  ardor: 'se quemó con Ardor',
  toxina: 'fue intoxicado',
  estatico: 'quedó Estático',
  sopor: 'se quedó dormido',
};

function combatant(mon) {
  return { mon, stages: { atk: 0, def: 0, spe: 0 }, disp: mon.hp, ox: 0, oy: 0, alpha: 1, scale: 1, show: true };
}

class Battle {
  constructor(opts, res) {
    this.o = opts;
    this.res = res;
    this.kind = opts.kind;
    this.trainer = opts.trainer || null;
    this.foeParty = opts.foes;
    this.foeIdx = 0;
    this.G = Game.G;
    this.mode = 'none'; // none|msg|action|moves|pact
    this.text = '';
    this.menuI = 0;
    this.moveI = 0;
    this.tweens = [];
    this.fxList = null;
    this.msgState = null;
    this.hpWait = null;
    this.t = 0;
    this.result = null;
    this.fleeAttempts = 0;
    this.participants = new Set();
    this.actionRes = null;
    this.pact = null;
    this.introTrainer = false;
    this.flash = 0;
    this.note = '';
  }

  enter() {
    Audio.playMusic(this.kind === 'trainer' ? 'trainer' : 'battle');
    this.run().catch((e) => {
      console.error(e);
      this.finish('fled');
    });
  }

  // ---------- utilidades async ----------
  tween(dur, fn) {
    return new Promise((res) => this.tweens.push({ t: 0, dur, fn, res }));
  }
  msg(str, hold = 0.65) {
    const pages = [];
    const lines = wrap(str, W - 24);
    for (let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3));
    return (async () => {
      for (const p of pages) {
        this.mode = 'msg';
        this.text = p;
        await new Promise((res) => (this.msgState = { shown: 0, total: p.join('\n').length, hold: 0, wait: hold, res }));
      }
      this.msgState = null;
    })();
  }
  animHp() {
    if (this.P.disp === this.P.mon.hp && this.E.disp === this.E.mon.hp) return Promise.resolve();
    return new Promise((res) => (this.hpWait = res));
  }
  nm(c) {
    const n = monName(c.mon);
    if (c === this.P) return n;
    return this.kind === 'wild' ? `${n} salvaje` : `${n} rival`;
  }

  // ---------- bucle principal ----------
  async run() {
    const G = this.G;
    this.pIdx = G.party.findIndex((m) => m.hp > 0);
    this.P = combatant(G.party[this.pIdx]);
    this.P.show = false;
    this.E = combatant(this.foeParty[0]);
    this.E.show = false;
    this.participants.add(this.P.mon.uid);
    G.dex.seen[this.E.mon.sp] = 1;
    await fadeTo(0, 0.35);
    if (this.kind === 'wild') {
      this.E.show = true;
      this.tween(0.5, (t) => (this.E.alpha = t));
      await this.msg(`¡Un ${monName(this.E.mon)} salvaje apareció!`);
    } else {
      this.introTrainer = true;
      await this.msg(`¡${this.trainer.name} te desafía a un combate!`);
      await this.msg(`${this.trainer.name} envía a ${monName(this.E.mon)}.`);
      this.introTrainer = false;
      await this.appear(this.E);
    }
    await this.msg(`¡Adelante, ${monName(this.P.mon)}!`, 0.4);
    await this.appear(this.P);
    for (;;) {
      const act = await this.askAction();
      const over = await this.turn(act);
      if (over) break;
    }
    await this.end();
  }

  async appear(c) {
    c.show = true;
    c.alpha = 0;
    Audio.sfx('pact_tick');
    await this.tween(0.4, (t) => {
      c.alpha = t;
      c.oy = (1 - t) * -16;
    });
    c.oy = 0;
    c.alpha = 1;
  }

  askAction() {
    return new Promise((res) => {
      this.actionRes = res;
      this.mode = 'action';
      this.menuI = 0;
    });
  }
  chosen(a) {
    const r = this.actionRes;
    this.actionRes = null;
    this.mode = 'none';
    r(a);
  }

  // ---------- selección de acciones ----------
  async onAction(i) {
    const P = this.P;
    if (i === 0) {
      this.mode = 'moves';
      this.moveI = 0;
      if (!P.mon.moves.some((m) => m.pp > 0)) this.chosen({ t: 'fight', move: makeMove('forcejeo') });
    } else if (i === 1) {
      this.mode = 'none';
      const id = await openBag({ battle: true });
      if (!id) {
        this.mode = 'action';
        return;
      }
      const it = ITEMS[id];
      if (it.kind === 'sigil') {
        if (this.kind === 'trainer') {
          await this.msg('¡No puedes sellar el Vínculo de un Eco que ya tiene compañero!');
          this.mode = 'action';
          return;
        }
        this.chosen({ t: 'sigil', id });
        return;
      }
      const idx = await openParty({ mode: 'item', title: 'USAR ' + it.name.toUpperCase() });
      if (idx < 0) {
        this.mode = 'action';
        return;
      }
      const mon = this.G.party[idx];
      const r = applyItem(mon, id);
      if (!r.ok) {
        await this.msg(r.msg);
        this.mode = 'action';
        return;
      }
      takeItem(this.G.bag, id);
      this.chosen({ t: 'item', msg: r.msg, sfx: r.sfx, mon });
    } else if (i === 2) {
      this.mode = 'none';
      const idx = await openParty({ mode: 'battle', active: this.pIdx });
      if (idx < 0) this.mode = 'action';
      else this.chosen({ t: 'switch', idx });
    } else if (i === 3) {
      if (this.kind === 'trainer') {
        this.mode = 'none';
        await this.msg('¡No puedes huir de un combate de entrenador!');
        this.mode = 'action';
      } else this.chosen({ t: 'run' });
    }
  }

  // ---------- turno ----------
  effSpeed(c) {
    return c.mon.stats.spe * stageMult(c.stages.spe) * (c.mon.status === 'estatico' ? 0.5 : 1);
  }

  foeMove() {
    const E = this.E, P = this.P;
    const usable = E.mon.moves.filter((m) => m.pp > 0);
    if (!usable.length) return makeMove('forcejeo');
    const scored = usable.map((mv) => {
      const d = MOVES[mv.id];
      let s = 0;
      if (d.pow > 0) {
        s = d.pow * typeEffect(d.type, SPECIES[P.mon.sp].type) * (SPECIES[E.mon.sp].type === d.type ? 1.5 : 1) * (d.acc / 100);
      } else if (d.effect && d.effect.status) s = P.mon.status ? 0 : 38;
      else if (d.effect && d.effect.stat) s = d.effect.target === 'self' ? (E.stages[d.effect.stat] < 1 ? 28 : 0) : P.stages[d.effect.stat] > -1 ? 26 : 0;
      else if (d.effect && d.effect.heal) s = E.mon.hp < E.mon.stats.hp * 0.5 ? 70 : 0;
      return { mv, s: s * (0.8 + Math.random() * 0.4) };
    });
    scored.sort((a, b) => b.s - a.s);
    if (this.kind === 'wild' && Math.random() < 0.35) return usable[Math.floor(Math.random() * usable.length)];
    if (this.kind === 'trainer' && Math.random() < 0.1) return usable[Math.floor(Math.random() * usable.length)];
    return scored[0].mv;
  }

  async turn(act) {
    const P = this.P, E = this.E;
    const eMove = this.foeMove();
    let skipFoe = false;

    if (act.t === 'switch') {
      await this.doSwitch(act.idx);
    } else if (act.t === 'item') {
      Audio.sfx(act.sfx || 'heal');
      await this.msg(act.msg);
      await this.animHp();
    } else if (act.t === 'sigil') {
      const ok = await this.doSigil(act.id);
      if (ok) {
        this.result = 'caught';
        return true;
      }
    } else if (act.t === 'run') {
      if (await this.tryFlee()) {
        this.result = 'fled';
        return true;
      }
    }

    if (act.t !== 'fight') {
      // solo ataca el rival
      await this.useMove(E, this.P, eMove);
      const o = await this.resolveFaints();
      if (o === 'over') return true;
      skipFoe = true;
    }

    if (!skipFoe) {
      const pm = act.move;
      const pPri = (MOVES[pm.id].priority || 0), ePri = (MOVES[eMove.id].priority || 0);
      let playerFirst;
      if (pPri !== ePri) playerFirst = pPri > ePri;
      else {
        const ps = this.effSpeed(P), es = this.effSpeed(E);
        playerFirst = ps === es ? Math.random() < 0.5 : ps > es;
      }
      const seq = playerFirst ? [[P, E, pm], [E, P, eMove]] : [[E, P, eMove], [P, E, pm]];
      for (const [a, d, mv] of seq) {
        if (a.mon.hp <= 0) continue;
        const pFoe = this.E, pPly = this.P;
        await this.useMove(a, d, mv);
        const o = await this.resolveFaints();
        if (o === 'over') return true;
        if (o === 'replaced' || pFoe !== this.E || pPly !== this.P) break;
      }
    }

    // efectos de fin de turno
    for (const c of [this.P, this.E]) {
      if (c.mon.hp > 0 && (c.mon.status === 'ardor' || c.mon.status === 'toxina')) {
        const dmg = Math.max(1, Math.floor(c.mon.stats.hp / 8));
        Audio.sfx('status');
        await this.msg(`¡${this.nm(c)} sufre por ${STATUS[c.mon.status].long}!`, 0.4);
        c.mon.hp = Math.max(0, c.mon.hp - dmg);
        await this.animHp();
        const o = await this.resolveFaints();
        if (o === 'over') return true;
        if (o === 'replaced') break;
      }
    }
    return false;
  }

  async useMove(att, def, mvSlot) {
    const m = att.mon;
    const d = MOVES[mvSlot.id];
    const n = this.nm(att);
    if (m.status === 'sopor') {
      if (m.sleep > 0) {
        m.sleep--;
        await this.msg(`${n} está profundamente dormido...`);
        return;
      }
      m.status = null;
      Audio.sfx('stat_up');
      await this.msg(`¡${n} despertó!`, 0.4);
    }
    if (m.status === 'estatico' && Math.random() < 0.25) {
      Audio.sfx('status');
      await this.msg(`¡${n} está paralizado y no puede moverse!`);
      return;
    }
    if (mvSlot.id !== 'forcejeo') mvSlot.pp = Math.max(0, mvSlot.pp - 1);
    await this.msg(`¡${n} usó ${d.name}!`, 0.45);
    if (d.acc && Math.random() * 100 >= d.acc) {
      await this.msg(`¡El ataque de ${n} falló!`, 0.5);
      return;
    }
    const side = att === this.P ? 'p' : 'e';
    if (d.pow > 0) {
      const { dmg, eff, crit } = calcDamage(att, def, d);
      this.lunge(att);
      await this.playFx(d.type, side);
      Audio.sfx(eff > 1 ? 'super' : eff < 1 ? 'weak' : crit ? 'crit' : 'hit');
      this.hitBlink(def);
      def.mon.hp = Math.max(0, def.mon.hp - dmg);
      await this.animHp();
      if (crit) await this.msg('¡Golpe crítico!', 0.4);
      if (eff > 1) await this.msg('¡Es muy eficaz!', 0.5);
      else if (eff < 1) await this.msg('No es muy eficaz...', 0.5);
      if (d.effect && d.effect.drain) {
        const heal = Math.max(1, Math.floor(dmg * d.effect.drain));
        att.mon.hp = Math.min(att.mon.stats.hp, att.mon.hp + heal);
        Audio.sfx('heal');
        await this.animHp();
        await this.msg(`¡${n} absorbió energía!`, 0.4);
      }
      if (d.recoil) {
        att.mon.hp = Math.max(0, att.mon.hp - Math.max(1, Math.floor(dmg * d.recoil)));
        await this.animHp();
        await this.msg(`¡${n} se hirió por el retroceso!`, 0.4);
      }
      if (def.mon.hp > 0 && d.effect && d.effect.status && !def.mon.status && Math.random() * 100 < d.effect.chance) {
        await this.inflict(def, d.effect.status);
      }
    } else {
      const e = d.effect || {};
      await this.playFx(d.type, side, true);
      if (e.stat) {
        const tgt = e.target === 'self' ? att : def;
        const cur = tgt.stages[e.stat];
        const nxt = clamp(cur + e.delta, -6, 6);
        if (nxt === cur) await this.msg(`¡${STAT_NAMES[e.stat]} de ${this.nm(tgt)} no puede ${e.delta > 0 ? 'subir' : 'bajar'} más!`, 0.5);
        else {
          tgt.stages[e.stat] = nxt;
          Audio.sfx(e.delta > 0 ? 'stat_up' : 'stat_down');
          await this.msg(`¡${STAT_NAMES[e.stat]} de ${this.nm(tgt)} ${e.delta > 0 ? 'subió' : 'bajó'}!`, 0.5);
        }
      } else if (e.status) {
        await this.inflict(def, e.status);
      } else if (e.heal) {
        if (att.mon.hp >= att.mon.stats.hp) await this.msg(`¡${n} ya tiene toda su salud!`, 0.5);
        else {
          att.mon.hp = Math.min(att.mon.stats.hp, att.mon.hp + Math.floor(att.mon.stats.hp * e.heal));
          Audio.sfx('heal');
          await this.animHp();
          await this.msg(`¡${n} recuperó salud!`, 0.5);
        }
      }
    }
  }

  async inflict(def, status) {
    const n = this.nm(def);
    if (def.mon.status) {
      await this.msg(`¡No tuvo efecto en ${n}!`, 0.5);
      return;
    }
    def.mon.status = status;
    if (status === 'sopor') def.mon.sleep = 1 + Math.floor(Math.random() * 3);
    Audio.sfx('status');
    await this.msg(`¡${n} ${STATUS_MSG[status]}!`, 0.55);
  }

  // Resuelve debilitamientos. Devuelve 'over' | 'replaced' | null
  async resolveFaints() {
    if (this.E.mon.hp <= 0) {
      const r = await this.foeFainted();
      if (r === 'win') {
        this.result = 'win';
        return 'over';
      }
      return 'replaced';
    }
    if (this.P.mon.hp <= 0) {
      const r = await this.playerFainted();
      if (r === 'lose') {
        this.result = 'lose';
        return 'over';
      }
      return 'replaced';
    }
    return null;
  }

  async faintAnim(c) {
    Audio.sfx('faint');
    await this.tween(0.55, (t) => {
      c.oy = t * 28;
      c.alpha = 1 - t;
    });
    c.show = false;
    c.oy = 0;
    c.alpha = 1;
  }

  async foeFainted() {
    const E = this.E;
    await this.faintAnim(E);
    await this.msg(`¡${this.nm(E)} fue derrotado!`, 0.5);
    const sp = SPECIES[E.mon.sp];
    const exp = Math.max(1, Math.floor((sp.xp * E.mon.lv) / 5 * (this.kind === 'trainer' ? 1.5 : 1)));
    const group = this.G.party.filter((m) => this.participants.has(m.uid) && m.hp > 0);
    const share = Math.max(1, Math.floor(exp / Math.max(1, group.length)));
    for (const mon of group) {
      await this.msg(`¡${monName(mon)} ganó ${share} puntos de EXP!`, 0.5);
      const evs = gainExp(mon, share);
      if (mon === this.P.mon) this.P.disp = Math.min(this.P.disp, mon.hp);
      for (const ev of evs) {
        Audio.sfx('levelup');
        await this.msg(`¡${monName(mon)} subió al nivel ${ev.lv}!`, 0.7);
        for (const id of ev.learn) await this.learn(mon, id);
      }
      if (mon === this.P.mon) await this.animHp();
    }
    if (this.kind === 'trainer' && this.foeIdx + 1 < this.foeParty.length) {
      this.foeIdx++;
      this.E = combatant(this.foeParty[this.foeIdx]);
      this.E.show = false;
      this.G.dex.seen[this.E.mon.sp] = 1;
      this.participants = new Set([this.P.mon.uid]);
      await this.msg(`${this.trainer.name} envía a ${monName(this.E.mon)}.`);
      await this.appear(this.E);
      return 'next';
    }
    return 'win';
  }

  async learn(mon, id) {
    const n = monName(mon);
    const mv = MOVES[id];
    if (mon.moves.length < 4) {
      mon.moves.push(makeMove(id));
      Audio.sfx('confirm');
      await this.msg(`¡${n} aprendió ${mv.name}!`);
      return;
    }
    await this.msg(`${n} quiere aprender ${mv.name}, pero ya conoce 4 movimientos.`);
    const c = await choice([`Aprender ${mv.name}`, 'No aprender'], { x: 4, y: 100 });
    if (c !== 0) {
      await this.msg(`${n} no aprendió ${mv.name}.`);
      return;
    }
    const k = await choice(mon.moves.map((m) => MOVES[m.id].name), { x: 4, y: 70, cancel: true });
    if (k < 0) {
      await this.msg(`${n} no aprendió ${mv.name}.`);
      return;
    }
    const old = MOVES[mon.moves[k].id].name;
    mon.moves[k] = makeMove(id);
    await this.msg(`${n} olvidó ${old} y aprendió ${mv.name}.`);
  }

  async playerFainted() {
    await this.faintAnim(this.P);
    await this.msg(`¡${monName(this.P.mon)} se debilitó!`, 0.5);
    if (!this.G.party.some((m) => m.hp > 0)) return 'lose';
    this.mode = 'none';
    const idx = await openParty({ mode: 'forced', active: -1 });
    await this.sendPlayer(idx);
    return 'switched';
  }

  async sendPlayer(idx) {
    this.pIdx = idx;
    this.P = combatant(this.G.party[idx]);
    this.P.show = false;
    this.participants.add(this.P.mon.uid);
    await this.msg(`¡Adelante, ${monName(this.P.mon)}!`, 0.4);
    await this.appear(this.P);
  }

  async doSwitch(idx) {
    await this.msg(`¡${monName(this.P.mon)}, regresa!`, 0.4);
    Audio.sfx('back');
    await this.tween(0.3, (t) => (this.P.alpha = 1 - t));
    this.P.show = false;
    await this.sendPlayer(idx);
  }

  async tryFlee() {
    this.fleeAttempts++;
    const ps = this.effSpeed(this.P), es = Math.max(1, Math.floor(this.effSpeed(this.E) / 4) % 256);
    const odds = Math.floor((ps * 32) / es) + 30 * this.fleeAttempts;
    if (odds > 255 || Math.random() * 256 < odds) {
      Audio.sfx('back');
      await this.msg('¡Escapaste sin problemas!');
      return true;
    }
    await this.msg('¡No pudiste escapar!');
    return false;
  }

  // ---------- Sellado de Vínculo ----------
  pactGame(power) {
    const E = this.E.mon;
    const sp = SPECIES[E.sp];
    const hpf = E.hp / E.stats.hp;
    let gold = (0.09 + 0.24 * (1 - hpf)) * power * (0.55 + 0.6 * sp.rare);
    const bonus = { sopor: 0.09, estatico: 0.06, ardor: 0.03, toxina: 0.03 }[E.status] || 0;
    gold = clamp(gold + bonus, 0.07, 0.55);
    const green = 0.12;
    const center = 0.25 + Math.random() * 0.5;
    return new Promise((res) => {
      this.pact = { pos: 0, dir: 1, speed: 0.85 + (1 - sp.rare) * 0.9, gold, green, center, res, done: false, laps: 0, wait: 0.45 };
      this.mode = 'pact';
    });
  }

  async doSigil(id) {
    takeItem(this.G.bag, id);
    const it = ITEMS[id];
    await this.msg(`¡${this.G.player.name} entona el Pacto con un ${it.name}!`, 0.5);
    const r = await this.pactGame(it.power);
    this.mode = 'none';
    const E = this.E.mon;
    let ok = r === 'gold';
    if (r === 'green') ok = Math.random() < 0.5 + 0.3 * (1 - E.hp / E.stats.hp);
    if (ok) {
      Audio.sfx('pact_ok');
      Audio.stopMusic();
      await this.tween(0.8, (t) => {
        this.E.scale = 1 - t * 0.9;
        this.E.alpha = 1 - t * 0.3;
      });
      this.E.show = false;
      await this.msg(`¡Vínculo sellado! ${monName(E)} se une a tu equipo.`, 0.8);
      this.G.dex.caught[E.sp] = 1;
      if (this.G.party.length < 6) this.G.party.push(E);
      else {
        this.G.box.push(E);
        await this.msg(`${monName(E)} fue enviado a la Reserva del Santuario.`);
      }
      return true;
    }
    Audio.sfx('pact_fail');
    const lines = [`¡${monName(E)} rompió el Pacto!`, '¡El Vínculo se desvaneció!', '¡Casi lo conseguiste!'];
    await this.msg(lines[Math.floor(Math.random() * lines.length)], 0.6);
    return false;
  }

  // ---------- efectos visuales ----------
  lunge(c) {
    const dir = c === this.P ? 1 : -1;
    this.tween(0.25, (t) => {
      const k = Math.sin(t * Math.PI);
      c.ox = dir * 10 * k;
      c.oy = -dir * 4 * k;
    }).then(() => {
      c.ox = 0;
      c.oy = 0;
    });
  }
  hitBlink(c) {
    return this.tween(0.45, (t) => {
      c.alpha = Math.floor(t * 8) % 2 ? 0.15 : 1;
      c.ox = Math.sin(t * 70) * 3 * (1 - t);
    }).then(() => {
      c.alpha = 1;
      c.ox = 0;
    });
  }
  playFx(type, side, self) {
    const from = side === 'p' ? PLY_C : FOE_C;
    const to = self ? from : side === 'p' ? FOE_C : PLY_C;
    return new Promise((res) => (this.fxList = { type, t: 0, dur: self ? 0.5 : 0.55, from, to, res, self }));
  }

  drawFx() {
    const f = this.fxList;
    if (!f) return;
    const t = f.t / f.dur;
    const { from, to, type } = f;
    const lerp = (a, b, k) => a + (b - a) * k;
    const col = {
      flama: ['#ff7a1a', '#ffd23f', '#e8452c'], marea: ['#3f8fe0', '#bfe6ff', '#7ef0e6'], raiz: ['#58b85a', '#a6d46f', '#2f7a3a'],
      trueno: ['#ffd93b', '#fff4b0', '#ffffff'], roca: ['#a58468', '#6d5442', '#d9c3a5'], brisa: ['#bff3ff', '#6fd0e0', '#ffffff'],
      umbra: ['#7449b8', '#c8b6ff', '#2b1850'], aurora: ['#fff1b8', '#ffb347', '#ffffff'], comun: ['#ffffff', '#d9d1ae', '#b3a97c'],
    }[type] || ['#fff', '#ddd', '#bbb'];
    const N = 8;
    for (let i = 0; i < N; i++) {
      const k = clamp(t * 1.4 - i * 0.05, 0, 1);
      if (k <= 0 || k >= 1) continue;
      const jit = Math.sin(i * 12.3 + f.t * 30);
      let x = lerp(from.x, to.x, k), y = lerp(from.y, to.y, k);
      const c = col[i % 3];
      switch (type) {
        case 'flama':
          y += jit * 4 - Math.sin(k * Math.PI) * 6;
          rect(x - 2, y - 2, 4 + (i % 2), 4 + (i % 2), c);
          if (t > 0.6) rect(to.x + jit * 10, to.y + Math.cos(i * 5) * 10 - (t - 0.6) * 12, 3, 3, col[(i + 1) % 3]);
          break;
        case 'marea':
          y += Math.sin(k * Math.PI) * -14;
          rect(x - 1, y - 2, 3, 5, c);
          if (t > 0.6) rect(to.x + Math.cos(i * 3) * (t - 0.5) * 40, to.y + Math.sin(i * 3) * (t - 0.5) * 30, 2, 2, col[1]);
          break;
        case 'raiz':
          x += Math.sin(k * 14 + i) * 5;
          y += Math.cos(k * 14 + i) * 5;
          rect(x - 1, y - 1, 4, 2, c);
          rect(x, y - 2, 2, 4, col[(i + 1) % 3]);
          break;
        case 'trueno':
          if (f.self) break;
          if (t > 0.25 && Math.floor(f.t * 30) % 2 === 0) {
            let yy = 0, xx = to.x + (i - 4) * 2;
            while (yy < to.y + 10) {
              rect(xx, yy, 2, 6, c);
              xx += ((yy / 6 + i) % 2 ? 3 : -3);
              yy += 6;
            }
          }
          break;
        case 'roca':
          if (f.self) break;
          x = to.x + (i - 4) * 7;
          y = lerp(-10, to.y + 14, clamp(t * 1.5 - i * 0.03, 0, 1));
          rect(x, y, 5, 5, c);
          rect(x + 1, y + 1, 2, 2, col[2]);
          break;
        case 'brisa':
          x = lerp(from.x - 8, to.x + 30, k);
          y = to.y - 20 + i * 6 + Math.sin(k * 10) * 3;
          rect(x, y, 10 + (i % 3) * 4, 1, c);
          break;
        case 'umbra': {
          const r = (t * 26 + i * 3) % 30;
          rect(to.x + Math.cos(i * 0.8) * r - 2, to.y + Math.sin(i * 0.8) * r - 2, 4, 4, c);
          break;
        }
        case 'aurora': {
          const px = to.x + (i - 4) * 8, py = to.y + 20 - t * 50 + (i % 3) * 6;
          rect(px, py - 2, 1, 5, c);
          rect(px - 2, py, 5, 1, c);
          break;
        }
        default:
          if (t > 0.35) {
            const r = (t - 0.35) * 40;
            rect(to.x + Math.cos(i * 0.785) * r - 1, to.y + Math.sin(i * 0.785) * r - 1, 3, 3, c);
          } else rect(x - 1, y - 1, 3, 3, c);
      }
    }
    if (type === 'trueno' && t > 0.3 && t < 0.8 && Math.floor(f.t * 20) % 2) rect(0, 0, W, 132, '#fff', 0.25);
  }

  // ---------- ciclo de vida ----------
  async end() {
    const r = this.result;
    if (r === 'win') {
      Audio.playMusic('victory', { after: this.o.returnMusic });
      if (this.kind === 'trainer') {
        this.introTrainer = true;
        await this.msg(this.trainer.win || '¡Has ganado!');
        this.introTrainer = false;
        const reward = this.trainer.reward || 0;
        if (reward) {
          this.G.money += reward;
          Audio.sfx('buy');
          await this.msg(`¡Ganaste $${reward} por vencer a ${this.trainer.name}!`);
        }
      }
    } else if (r === 'lose') {
      await this.msg(`¡${this.G.player.name} no tiene más Ecos en condiciones de luchar!`);
      if (this.trainer && this.trainer.lose) await this.msg(this.trainer.lose);
    }
    this.finish(r);
  }
  async finish(r) {
    await fadeTo(1, 0.3);
    popScene();
    if (r !== 'win' && r !== 'caught') Audio.playMusic(this.o.returnMusic || 'town');
    if (r === 'caught') Audio.playMusic(this.o.returnMusic || 'town');
    this.res({ result: r, caught: r === 'caught' });
  }

  // ---------- update ----------
  update(dt) {
    this.t += dt;
    // tweens
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        this.tweens.splice(i, 1);
        tw.res();
      }
    }
    // fx
    if (this.fxList) {
      this.fxList.t += dt;
      if (this.fxList.t >= this.fxList.dur) {
        const r = this.fxList.res;
        this.fxList = null;
        r();
      }
    }
    // hp
    for (const c of [this.P, this.E]) {
      if (!c) continue;
      const target = c.mon.hp;
      if (c.disp !== target) {
        const rate = Math.max(25, c.mon.stats.hp * 0.9) * dt;
        if (Math.abs(c.disp - target) <= rate) c.disp = target;
        else c.disp += Math.sign(target - c.disp) * rate;
      }
    }
    if (this.hpWait && this.P.disp === this.P.mon.hp && this.E.disp === this.E.mon.hp) {
      const r = this.hpWait;
      this.hpWait = null;
      r();
    }
    // mensajes
    const ms = this.msgState;
    if (ms) {
      if (ms.shown < ms.total) {
        ms.shown = Math.min(ms.total, ms.shown + dt * 60);
        if (Input.pressed('a')) ms.shown = ms.total;
      } else {
        ms.hold += dt;
        if (ms.hold >= ms.wait || Input.pressed('a')) {
          this.msgState = null;
          ms.res();
        }
      }
      return;
    }
    if (this.mode === 'action') this.updateAction();
    else if (this.mode === 'moves') this.updateMoves();
    else if (this.mode === 'pact') this.updatePact(dt);
  }

  updateAction() {
    let i = this.menuI;
    if (Input.pressed('left') && i % 2 === 1) i--;
    if (Input.pressed('right') && i % 2 === 0) i++;
    if (Input.pressed('up') && i >= 2) i -= 2;
    if (Input.pressed('down') && i < 2) i += 2;
    if (i !== this.menuI) {
      this.menuI = i;
      Audio.sfx('select');
    }
    if (Input.pressed('a')) {
      Audio.sfx('confirm');
      this.onAction(this.menuI);
    }
  }
  updateMoves() {
    const mv = this.P.mon.moves;
    const n = mv.length;
    if (Input.pressed('up')) {
      this.moveI = (this.moveI + n - 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('down')) {
      this.moveI = (this.moveI + 1) % n;
      Audio.sfx('select');
    }
    if (Input.pressed('b')) {
      Audio.sfx('back');
      this.mode = 'action';
    }
    if (Input.pressed('a')) {
      const m = mv[this.moveI];
      if (m.pp <= 0) {
        Audio.sfx('bump');
        this.note = '¡No quedan PP!';
        this.noteT = 1;
      } else {
        Audio.sfx('confirm');
        this.chosen({ t: 'fight', move: m });
      }
    }
    if (this.noteT > 0) this.noteT -= 1 / 60;
  }
  updatePact(dt) {
    const p = this.pact;
    if (p.done) {
      p.wait -= dt;
      if (p.wait <= 0) {
        const r = p.res;
        this.pact = null;
        r(p.result);
      }
      return;
    }
    p.pos += p.dir * p.speed * dt;
    if (p.pos >= 1) {
      p.pos = 1;
      p.dir = -1;
      p.laps++;
    } else if (p.pos <= 0) {
      p.pos = 0;
      p.dir = 1;
      p.laps++;
    }
    if (Math.floor(p.pos * 20) !== p.lastTick) {
      p.lastTick = Math.floor(p.pos * 20);
      Audio.sfx('pact_tick');
    }
    const press = Input.pressed('a');
    if (press || p.laps >= 8) {
      const dist = Math.abs(p.pos - p.center);
      p.done = true;
      p.result = !press ? 'miss' : dist <= p.gold / 2 ? 'gold' : dist <= p.gold / 2 + p.green / 2 ? 'green' : 'miss';
      Audio.sfx(p.result === 'miss' ? 'bump' : 'confirm');
    }
  }

  // ---------- dibujo ----------
  ellipse(cx, cy, rx, ry, color) {
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
      rect(cx - half, cy + dy, half * 2, 1, color);
    }
  }
  drawBackground() {
    for (let y = 0; y < 66; y += 3) rect(0, y, W, 3, `rgb(${150 + y * 0.8},${205 + y * 0.3},${240})`);
    for (let x = 0; x < W; x += 2) {
      const h = 58 + Math.sin(x / 14) * 5 + Math.sin(x / 5) * 1.5;
      rect(x, h, 2, 74 - h, '#3f9e6a');
    }
    // nubes
    const cx = (this.t * 4) % (W + 40) - 20;
    rect(cx, 14, 22, 5, '#ffffff', 0.85);
    rect(cx + 4, 11, 14, 4, '#ffffff', 0.85);
    rect((cx + 80) % (W + 30), 30, 18, 4, '#ffffff', 0.7);
    for (let y = 70; y < 132; y += 4) rect(0, y, W, 4, ((y / 4) | 0) % 2 ? '#6bbf5a' : '#5fb350');
    this.ellipse(FOE_C.x, 80, 38, 6, '#4a9a46');
    this.ellipse(FOE_C.x, 79, 36, 5, '#7fd06a');
    this.ellipse(PLY_C.x, 122, 42, 7, '#4a9a46');
    this.ellipse(PLY_C.x, 121, 40, 6, '#7fd06a');
  }
  drawSprite(c, isPlayer) {
    if (!c.show) return;
    const big = SPECIES[c.mon.sp].art.crest;
    const size = (isPlayer ? 64 : big ? 80 : 64) * c.scale;
    const cx = (isPlayer ? PLY_C.x : FOE_C.x) + c.ox;
    const bottom = (isPlayer ? 120 : 80) + c.oy;
    const img = getCreature(c.mon.sp, isPlayer ? 'back' : 'front');
    blit(img, cx - size / 2, bottom - size, size, size, isPlayer, c.alpha);
  }
  infoBox(c, x, y, w, isPlayer) {
    const m = c.mon;
    const h = isPlayer ? 38 : 30;
    panel(x, y, w, h);
    text(monName(m), x + 7, y + 6, PAL.ink);
    text('Nv' + m.lv, x + w - 8, y + 6, PAL.ink, { align: 'right' });
    text('PS', x + 7, y + 17, PAL.ink2, { font: small });
    const p = c.disp / m.stats.hp;
    bar(x + 18, y + 17, w - 28, p, hpColor(p));
    if (m.status) {
      const s = STATUS[m.status];
      rect(x + 7, y + 24 - (isPlayer ? 0 : 1), 14, 5, s.color);
      text(s.name, x + 8, y + 23 - (isPlayer ? 0 : 1), '#fff', { font: 'bold 5px "Courier New", monospace' });
    }
    if (isPlayer) {
      text(`${Math.ceil(c.disp)}/${m.stats.hp}`, x + w - 8, y + 24, PAL.ink, { align: 'right', font: small });
      const base = expForLevel(m.lv), nxt = expForLevel(m.lv + 1);
      rect(x + 7, y + 32, w - 14, 2, PAL.ink);
      rect(x + 8, y + 32, Math.round((w - 16) * clamp((m.exp - base) / (nxt - base), 0, 1)), 1, '#3fb6e8');
    } else if (this.G.dex.caught[m.sp] && this.kind === 'wild') {
      drawMatrix(['.aa.', 'aaaa', 'aaaa', '.aa.'], x + w - 12, y + 24, { a: PAL.red });
    }
  }
  draw() {
    this.drawBackground();
    if (this.introTrainer && this.trainer) {
      const img = getChar(this.trainer.look || 'velo', 0, 0);
      this.ellipse(FOE_C.x, 80, 30, 5, '#4a9a46');
      blit(img, FOE_C.x - 32, 80 - 64, 64, 64);
    }
    if (this.E) this.drawSprite(this.E, false);
    if (this.P) this.drawSprite(this.P, true);
    this.drawFx();
    if (this.E && this.E.show) this.infoBox(this.E, 4, 6, 86, false);
    if (this.P && this.P.show) this.infoBox(this.P, 66, 90, 92, true);
    this.drawBottom();
  }
  drawBottom() {
    panel(2, 132, W - 4, 58);
    if (this.mode === 'action') {
      text(`¿Qué hará`, 10, 142, PAL.ink);
      text(`${monName(this.P.mon)}?`, 10, 154, PAL.ink);
      panel(72, 132, 86, 58, 'dark');
      ['LUCHAR', 'MOCHILA', 'EQUIPO', 'HUIR'].forEach((o, i) => {
        const x = 86 + (i % 2) * 32, y = 145 + ((i / 2) | 0) * 22;
        text(o, x, y, PAL.paper, { font: 'bold 7px "Courier New", monospace' });
        if (i === this.menuI) cursor(x - 9, y + 1, PAL.gold);
      });
    } else if (this.mode === 'moves') {
      const mv = this.P.mon.moves;
      mv.forEach((m, i) => {
        const y = 138 + i * 12;
        text(MOVES[m.id].name, 16, y, m.pp > 0 ? PAL.ink : '#9a9a9a');
        if (i === this.moveI) cursor(7, y + 1, PAL.red);
      });
      panel(100, 132, 58, 58, 'dark');
      const cur = mv[this.moveI];
      if (cur) {
        const d = MOVES[cur.id];
        typeBadge(d.type, 108, 138);
        text(`PP ${cur.pp}/${d.pp}`, 108, 150, PAL.paper, { font: small });
        text(d.pow ? `Pod. ${d.pow}` : 'Estado', 108, 160, PAL.paper, { font: small });
        text(d.acc ? `Prec. ${d.acc}` : '', 108, 170, PAL.paper, { font: small });
        if (this.noteT > 0) text(this.note, 108, 180, PAL.gold, { font: small });
      }
    } else if (this.mode === 'pact' && this.pact) {
      this.drawPact();
    } else if (Array.isArray(this.text)) {
      this.text.forEach((ln, i) => {
        let n = this.msgState ? Math.floor(this.msgState.shown) : 9999;
        for (let k = 0; k < i; k++) n -= this.text[k].length + 1;
        const part = ln.slice(0, Math.max(0, n));
        if (part) text(part, 10, 140 + i * 11, PAL.ink);
      });
    }
  }
  drawPact() {
    const p = this.pact;
    text('Anillo de Pacto', 80, 137, PAL.ink, { align: 'center' });
    const x = 14, y = 152, w = 132, h = 14;
    rect(x - 2, y - 2, w + 4, h + 4, PAL.ink);
    rect(x, y, w, h, '#3a3650');
    const gz = (p.gold + p.green) * w, gold = p.gold * w;
    rect(x + (p.center * w - gz / 2), y, gz, h, '#46a64a');
    rect(x + (p.center * w - gold / 2), y, gold, h, PAL.gold);
    const cx = x + p.pos * w;
    rect(cx - 1, y - 4, 3, h + 8, p.done ? PAL.red : '#ffffff');
    rect(cx - 2, y - 5, 5, 2, PAL.ink);
    if (p.done) {
      const label = p.result === 'gold' ? '¡RESONANCIA!' : p.result === 'green' ? '¡Casi...!' : 'Fallaste';
      text(label, 80, 174, p.result === 'miss' ? PAL.red : PAL.green, { align: 'center' });
    } else text('Pulsa A en la zona dorada', 80, 174, PAL.ink2, { align: 'center', font: small });
  }
}

export function startBattle(opts) {
  return new Promise((res) => pushScene(new Battle(opts, res)));
}
