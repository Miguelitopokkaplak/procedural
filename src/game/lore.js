// lore.js — Capítulos, misiones y textos del diario en juego.
export const CHAPTERS = [
  { n: 1, title: 'Brote de Alba', guardian: 'SYLVA · Raíz', place: 'Aldea Brote → Ciudad Alba', ready: true,
    text: 'Orrin te entrega tu primer Eco. Los Reclutas del Velo Gris merodean por la Ruta 1. Sylva te espera en Ciudad Alba.' },
  { n: 2, title: 'Sal y Niebla', guardian: 'MARÉN · Marea', place: 'Puerto Calma · Isla Faro',
    text: 'Los Ecos de los pescadores desaparecen. El Velo prueba un Sigilo Mudo en la Isla Faro.' },
  { n: 3, title: 'Corriente Rota', guardian: 'ZAFIRA · Trueno', place: 'Bosque Hilo · Villa Chispa',
    text: 'La planta eléctrica de Zafira es saboteada por Hilo Cárdeno. Kael se une a tu causa.' },
  { n: 4, title: 'Corazón de Piedra', guardian: 'GORGO · Roca', place: 'Minas de Granito',
    text: 'Gorgo guarda la Runa de la Primera Voz. Hilo Plomo derrumba la mina.' },
  { n: 5, title: 'Brasa y Ceniza', guardian: 'ASCUA · Flama', place: 'Volcán Ceniza',
    text: 'Ascua forja el Sigilo Rojo. El volcán despierta por un ritual del Velo.' },
  { n: 6, title: 'Islas del Cielo', guardian: 'AELIA · Brisa', place: 'Torres del Viento',
    text: 'Hilo Plata te engaña y roba el Mapa del Telar. Kael te rescata.' },
  { n: 7, title: 'Lo que calla la sombra', guardian: 'VESPER · Umbra', place: 'Ciudad Penumbra · Telar del Silencio',
    text: 'Vesper revela que Morvane fue Escucha-ecos. Infiltras el Telar del Silencio.' },
  { n: 8, title: 'Concordia del Alba', guardian: 'AURELIA · Aurora', place: 'Ciudad Zénit · Torneo',
    text: 'Torneo de los ocho Guardianes. Final en la cima del Primer Amanecer contra Morvane.' },
];

export const WORLD_LORE = [
  'ÉTERIA nació del Primer Amanecer, que se rompió en ocho Ecos primordiales: Flama, Marea, Raíz, Trueno, Roca, Brisa, Umbra y Aurora.',
  'Las criaturas son los ECOS. Los humanos viven con ellos mediante el PACTO, un ritual de ritmo y respiración que crea un Vínculo.',
  'La ORDEN DEL VELO GRIS cree que los Ecos son la causa del caos y quiere acallarlos a todos en el Telar del Silencio.',
];

export function questList(G) {
  const f = G.flags;
  const list = [];
  list.push({ name: 'El primer Pacto', done: !!f.starter, desc: 'Visita a Orrin en su cabaña y elige a tu primer Eco.' });
  if (f.starter) {
    list.push({ name: 'Rumbo a Ciudad Alba', done: !!f.defeated_velo1, desc: 'Cruza la Ruta 1 y vence al Recluta del Velo que bloquea el paso.' });
    list.push({
      name: 'Entrenadores de la Ruta 1',
      done: !!(f.defeated_teo && f.defeated_lia),
      desc: `Derrota a los entrenadores de la ruta (${(f.defeated_teo ? 1 : 0) + (f.defeated_lia ? 1 : 0)}/2).`,
    });
  }
  if (f.medal_quest || f.medal_done) {
    list.push({
      name: 'El Medallón de Luna', done: !!f.medal_done, side: true,
      desc: f.medal_done ? 'Devolviste el medallón a Mara.' : G.bag.medallon ? 'Devuelve el medallón a Mara en Aldea Brote.' : 'Mara perdió su medallón en la hierba alta al este de la Ruta 1.',
    });
  }
  return list;
}
