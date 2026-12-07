import { monName } from './monsters.js';
// items.js — Objetos del juego.
// kind: heal | cure | sigil | revive | key | quest
export const ITEMS = {
  pocion: { name: 'Poción de Alba', kind: 'heal', amount: 20, price: 100, desc: 'Restaura 20 PS.' },
  superpocion: { name: 'Poción Plena', kind: 'heal', amount: 50, price: 250, desc: 'Restaura 50 PS.' },
  antidoto: { name: 'Antídoto Lunar', kind: 'cure', cures: ['toxina', 'ardor', 'estatico', 'sopor'], price: 80, desc: 'Cura cualquier estado alterado.' },
  elixir: { name: 'Savia Eco', kind: 'revive', price: 400, desc: 'Revive a un Eco con la mitad de PS.' },
  sigilo: { name: 'Sigilo Simple', kind: 'sigil', power: 1, price: 60, desc: 'Runa de cera para sellar un Vínculo.' },
  sigilofino: { name: 'Sigilo Fino', kind: 'sigil', power: 1.35, price: 150, desc: 'Zona de resonancia más amplia.' },
  sigilolunar: { name: 'Sigilo Lunar', kind: 'sigil', power: 1.7, price: 400, desc: 'Resonancia muy amplia. Raro.' },
  medallon: { name: 'Medallón de Luna', kind: 'quest', desc: 'Medallón de plata con una luna grabada.' },
  diario: { name: 'Diario de Ecos', kind: 'key', desc: 'Registra a los Ecos que conoces.' },
};

// Tienda del Emporio Brote
export const SHOP_ACT1 = ['sigilo', 'pocion', 'antidoto'];

export function addItem(bag, id, n = 1) {
  bag[id] = (bag[id] || 0) + n;
}
export function takeItem(bag, id, n = 1) {
  if (!bag[id]) return false;
  bag[id] -= n;
  if (bag[id] <= 0) delete bag[id];
  return true;
}

// Aplica un objeto a un Eco. Devuelve { ok, msg }
export function applyItem(mon, id) {
  const it = ITEMS[id];
  const n = monName(mon);
  if (!it) return { ok: false, msg: 'No tiene efecto.' };
  if (it.kind === 'heal') {
    if (mon.hp <= 0) return { ok: false, msg: `${n} no puede usar eso estando debilitado.` };
    if (mon.hp >= mon.stats.hp) return { ok: false, msg: `${n} ya tiene toda su salud.` };
    const before = mon.hp;
    mon.hp = Math.min(mon.stats.hp, mon.hp + it.amount);
    return { ok: true, msg: `${n} recuperó ${mon.hp - before} PS.`, sfx: 'heal' };
  }
  if (it.kind === 'cure') {
    if (mon.hp <= 0 || !mon.status) return { ok: false, msg: 'No tendría efecto.' };
    mon.status = null;
    mon.sleep = 0;
    return { ok: true, msg: `${n} se recuperó de su estado.`, sfx: 'heal' };
  }
  if (it.kind === 'revive') {
    if (mon.hp > 0) return { ok: false, msg: 'No tendría efecto.' };
    mon.hp = Math.max(1, Math.floor(mon.stats.hp / 2));
    mon.status = null;
    return { ok: true, msg: `${n} volvió a la vida.`, sfx: 'heal' };
  }
  return { ok: false, msg: 'No se puede usar así.' };
}
