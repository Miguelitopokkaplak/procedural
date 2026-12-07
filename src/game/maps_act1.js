// maps_act1.js — Acto I: Aldea Brote + Ruta 1 (+ interiores).
// Dirs: 0 abajo, 1 izquierda, 2 derecha, 3 arriba.

const grid = (w, h, ch = '.') => Array.from({ length: h }, () => Array(w).fill(ch));
function rect(g, x, y, w, h, ch) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch;
}
function border(g, ch = 'T') {
  const h = g.length, w = g[0].length;
  rect(g, 0, 0, w, 1, ch);
  rect(g, 0, h - 1, w, 1, ch);
  rect(g, 0, 0, 1, h, ch);
  rect(g, w - 1, 0, 1, h, ch);
}
function house(g, x, y, w, roof, doorOff) {
  rect(g, x, y, w, 2, roof);
  for (let i = 0; i < w; i++) {
    const d = i - doorOff;
    g[y + 2][x + i] = d === 0 ? 'D' : d !== 0 && d % 2 === 0 ? 'N' : 'W';
  }
  return { x: x + doorOff, y: y + 2 };
}
const toRows = (g) => g.map((r) => r.join(''));
function indoor(w, h) {
  const g = grid(w, h, 'p');
  rect(g, 0, 0, w, 2, 'w');
  return g;
}

// ============ ALDEA BROTE ============
const aldeaG = grid(22, 20);
border(aldeaG);
rect(aldeaG, 10, 0, 2, 13, '=');
rect(aldeaG, 4, 6, 13, 1, '=');
rect(aldeaG, 4, 11, 1, 2, '=');
rect(aldeaG, 16, 11, 1, 2, '=');
rect(aldeaG, 4, 12, 13, 1, '=');
const dCasa = house(aldeaG, 3, 3, 4, 'R', 1);
const dOrrin = house(aldeaG, 15, 3, 4, 'B', 1);
const dTienda = house(aldeaG, 3, 8, 4, 'B', 1);
const dSanta = house(aldeaG, 15, 8, 4, 'R', 1);
rect(aldeaG, 6, 8, 2, 1, '*');
rect(aldeaG, 13, 14, 5, 2, '*');
rect(aldeaG, 3, 15, 6, 3, '~');
rect(aldeaG, 2, 14, 8, 1, 'F');
rect(aldeaG, 18, 13, 2, 5, 'T');
rect(aldeaG, 1, 9, 1, 8, 'T');
rect(aldeaG, 9, 15, 2, 3, 'T');
aldeaG[7][8] = 'S';
aldeaG[6][17] = 'S';
aldeaG[11][17] = 'S';
aldeaG[11][3] = 'S';
rect(aldeaG, 13, 9, 1, 1, '*');

// ============ INTERIORES ============
const casaG = indoor(8, 8);
rect(casaG, 1, 1, 2, 1, 'x');
casaG[1][6] = 'P';
casaG[2][1] = 'b';
casaG[4][5] = 't';
rect(casaG, 3, 3, 2, 2, 'r');
rect(casaG, 3, 7, 2, 1, 'm');

const cabG = indoor(8, 8);
rect(cabG, 1, 1, 2, 1, 'x');
rect(cabG, 5, 1, 2, 1, 'x');
cabG[3][3] = 't';
cabG[3][5] = 't';
cabG[2][0] = 'P';
rect(cabG, 2, 5, 4, 1, 'r');
rect(cabG, 3, 7, 2, 1, 'm');

const santG = indoor(8, 8);
santG[1][1] = 'P';
santG[1][6] = 'P';
santG[2][4] = 'h';
rect(santG, 3, 4, 3, 1, 'c');
rect(santG, 3, 6, 2, 1, 'r');
rect(santG, 3, 7, 2, 1, 'm');
santG[2][1] = 'P';

const tiendaG = indoor(8, 8);
rect(tiendaG, 1, 1, 2, 1, 'x');
rect(tiendaG, 5, 1, 2, 1, 'x');
rect(tiendaG, 2, 4, 4, 1, 'c');
rect(tiendaG, 3, 7, 2, 1, 'm');

// ============ RUTA 1 ============
const rG = grid(20, 34);
rect(rG, 0, 0, 2, 34, 'T');
rect(rG, 18, 0, 2, 34, 'T');
rect(rG, 0, 0, 20, 2, 'T');
rect(rG, 0, 32, 20, 2, 'T');
rect(rG, 9, 0, 2, 34, '=');
rect(rG, 3, 18, 6, 1, '=');
rect(rG, 3, 26, 5, 5, ',');
rect(rG, 12, 25, 5, 6, ',');
rect(rG, 3, 21, 4, 3, ',');
rect(rG, 12, 18, 5, 4, ',');
rect(rG, 3, 8, 5, 6, ',');
rect(rG, 12, 6, 6, 7, ',');
rect(rG, 3, 14, 4, 3, '~');
rect(rG, 2, 24, 3, 1, 'T');
rect(rG, 16, 23, 2, 1, 'T');
rect(rG, 12, 15, 5, 2, 'T');
rect(rG, 2, 5, 3, 2, 'T');
rect(rG, 2, 4, 7, 1, 'T');
rect(rG, 11, 4, 7, 1, 'T');
rG[4][10] = 'o';
rG[31][11] = 'S';
rG[19][11] = '*';
rG[19][12] = '*';

const GRASS1 = [
  { sp: 'alitu', min: 3, max: 5, w: 32 },
  { sp: 'chispin', min: 3, max: 5, w: 24 },
  { sp: 'roquin', min: 3, max: 5, w: 20 },
  { sp: 'brotto', min: 3, max: 4, w: 8 },
  { sp: 'polilux', min: 4, max: 5, w: 12 },
  { sp: 'lumina', min: 4, max: 5, w: 4 },
];

export const START = { map: 'casa', x: 3, y: 5, dir: 0 };

const mom = {
  id: 'mama', x: 5, y: 3, dir: 1, look: 'girl',
  async talk(api) {
    if (!api.flag('starter')) {
      await api.say(['MAMÁ: ¡Buenos días, {p}! Hoy cumples dieciséis y el Mentor Orrin te espera en su cabaña, al norte de la aldea.', 'MAMÁ: Dicen que hoy te dará tu primer Eco. ¡No lo hagas esperar!']);
      return;
    }
    if (!api.flag('mama_gift')) {
      api.setFlag('mama_gift', 1);
      await api.say('MAMÁ: ¡Qué orgullo! Toma, unas Pociones para el camino.');
      await api.giveItem('pocion', 3);
    }
    await api.say('MAMÁ: Descansa un poco, que se te ve cansado...');
    await api.healParty();
    await api.say('MAMÁ: ¡Listo! Tus Ecos están como nuevos.');
  },
};

const orrin = {
  id: 'orrin', x: 4, y: 3, dir: 0, look: 'mentor',
  async talk(api) {
    if (!api.flag('starter')) {
      await api.say([
        'ORRIN: ¡Ya estás aquí, {p}! Siempre fuiste puntual con el alba.',
        'ORRIN: Hace mil años el Primer Amanecer se rompió en ocho Ecos. Ellos dieron forma al mundo... y a las criaturas que hoy llamamos Ecos.',
        'ORRIN: Hoy sellarás tu primer Vínculo. Elige con el corazón.',
      ]);
      const sp = await api.pickStarter();
      api.giveMon(sp, 5);
      api.setFlag('starter', sp);
      await api.say(['ORRIN: ¡Un Vínculo precioso! Cuídalo y él te cuidará a ti.']);
      await api.say(['KAEL: ¡Eh, no tan rápido, Orrin! ¡Yo también quiero un Eco!', 'KAEL: Mira, {p}... ya que estamos, ¡enfrentémonos! Quiero ver quién será Campeón primero.']);
      const counter = { cindrel: 'nerit', nerit: 'brotto', brotto: 'cindrel' }[sp];
      await api.trainerBattle({
        id: 'kael1', name: 'KAEL', look: 'rival', team: [{ sp: counter, lv: 5 }], reward: 150, canLose: true,
        win: 'KAEL: ¡Ja! ¡Este es solo el principio!',
        lose: 'KAEL: ¡He ganado! Practica más y ven a verme.',
      });
      await api.say(['KAEL: Me voy a la Ruta 1. ¡Nos vemos en Ciudad Alba!']);
      api.setFlag('kael_gone', 1);
      await api.say(['ORRIN: Toma estos Sigilos. Con ellos podrás sellar Vínculos con Ecos salvajes: canta el Pacto y pulsa A en el momento justo.']);
      await api.giveItem('sigilo', 5);
      await api.giveItem('diario', 1);
      await api.say(['ORRIN: Ese Diario registrará cada Eco que conozcas. Se rumorea que hombres de capucha gris merodean por la Ruta 1... La Orden del Velo Gris. ¡Ten cuidado!']);
      await api.say(['ORRIN: Tu camino lleva a Ciudad Alba, donde la Guardiana Sylva te espera.']);
      return;
    }
    const lines = [
      'ORRIN: Sigue el sendero al norte. Y recuerda: los Ecos débiles se sellan más fácil, y los dormidos también.',
      'ORRIN: Un Eco de Flama teme a la Marea; la Marea, a la Raíz; la Raíz, a la Flama. Es el ciclo del Alba.',
    ];
    await api.say(lines[Math.floor(Math.random() * lines.length)]);
  },
};

const kaelCab = {
  id: 'kael_cab', x: 6, y: 5, dir: 1, look: 'rival', showIf: (G) => !G.flags.kael_gone,
  async talk(api) {
    await api.say('KAEL: ¡Espero a que termines con Orrin, {p}!');
  },
};

const nurse = {
  id: 'nurse', x: 4, y: 3, dir: 0, look: 'nurse',
  async talk(api) {
    await api.say('ENFERMERA: Bienvenido al Santuario del Alba. ¿Quieres que cuide de tus Ecos?');
    const c = await api.choice(['Sí, por favor', 'No, gracias']);
    if (c === 0) {
      await api.say('ENFERMERA: Pon tus Ecos sobre el altar...');
      await api.healParty(true);
      api.setFlag('last_heal', 1);
      await api.say('ENFERMERA: ¡Listo! Tus Ecos están radiantes. ¡Vuelve cuando quieras!');
    } else await api.say('ENFERMERA: Aquí estaremos cuando nos necesites.');
  },
};

const clerk = {
  id: 'clerk', x: 3, y: 3, dir: 0, look: 'shop',
  async talk(api) {
    await api.say('DEPENDIENTE: ¡Bienvenido al Emporio Brote!');
    await api.shop(['sigilo', 'pocion', 'antidoto']);
    await api.say('DEPENDIENTE: ¡Gracias por tu visita!');
  },
};

export const MAPS = {
  aldea: {
    name: 'ALDEA BROTE', rows: toRows(aldeaG), music: 'town',
    warps: [
      { x: dCasa.x, y: dCasa.y, to: 'casa', tx: 3, ty: 6, dir: 3 },
      { x: dOrrin.x, y: dOrrin.y, to: 'cabana', tx: 3, ty: 6, dir: 3 },
      { x: dTienda.x, y: dTienda.y, to: 'tienda', tx: 3, ty: 6, dir: 3 },
      { x: dSanta.x, y: dSanta.y, to: 'santuario', tx: 3, ty: 6, dir: 3 },
      ...[10, 11].map((x) => ({ x, y: 0, to: 'ruta1', tx: x - 1 + 0, ty: 32, dir: 3, needFlag: 'starter', deny: 'Tu mamá te llama: "¡Primero ve a ver a Orrin, {p}!"' })),
    ],
    signs: {
      '8,7': 'ALDEA BROTE\n"Donde el Alba despierta primero."',
      '17,6': 'CABAÑA DE ORRIN\nEscucha-ecos y cartógrafo.',
      '17,11': 'SANTUARIO DEL ALBA\nDescanso para Ecos y viajeros.',
      '3,11': 'EMPORIO BROTE\nSigilos, pociones y más.',
    },
    npcs: [
      {
        id: 'mara', x: 13, y: 8, dir: 1, look: 'old',
        async talk(api) {
          if (api.flag('medal_done')) {
            await api.say('MARA: Gracias de nuevo, {p}. Mi medallón brilla otra vez.');
          } else if (api.hasItem('medallon')) {
            await api.say(['MARA: ¡Ese es mi MEDALLÓN DE LUNA! ¡Lo encontraste!', 'MARA: Mi difunto esposo me lo regaló. Toma, es poco, pero es de corazón.']);
            api.removeItem('medallon');
            api.setFlag('medal_done', 1);
            await api.giveItem('sigilofino', 3);
            await api.giveMoney(300);
            await api.say('MARA: ¡Que el Alba te acompañe!');
          } else if (api.flag('medal_quest')) {
            await api.say('MARA: Lo perdí paseando por la Ruta 1, entre la hierba alta del este. ¡Ojalá aparezca!');
          } else {
            await api.say(['MARA: Ay, {p}... perdí mi MEDALLÓN DE LUNA en la Ruta 1, entre la hierba alta.', 'MARA: Si lo encuentras, te lo agradecería con el alma.']);
            api.setFlag('medal_quest', 1);
            await api.say('(Misión nueva: El Medallón de Luna)');
          }
        },
      },
      {
        id: 'chico', x: 7, y: 13, dir: 0, look: 'kid',
        async talk(api) {
          await api.say(['NIÑO: ¿Sabías que en la hierba alta viven Ecos salvajes? ¡Si debilitas a uno puedes sellarlo con un Sigilo!', 'NIÑO: Los Ecos dormidos o paralizados se resisten menos.']);
        },
      },
      {
        id: 'forastero', x: 12, y: 9, dir: 3, look: 'velo',
        async talk(api) {
          if (!api.flag('starter')) await api.say('FORASTERO: ...Hmm. Nada que ver aquí.');
          else await api.say(['FORASTERO: El Santuario brilla demasiado... El Velo pronto lo apagará.', 'FORASTERO: ...¡Digo, nada! Sigue tu camino, chico.']);
        },
      },
    ],
  },
  casa: {
    name: 'TU CASA', rows: toRows(casaG), music: 'town',
    warps: [3, 4].map((x) => ({ x, y: 7, to: 'aldea', tx: dCasa.x, ty: dCasa.y + 1, dir: 0 })),
    signs: {},
    npcs: [mom],
  },
  cabana: {
    name: 'CABAÑA DE ORRIN', rows: toRows(cabG), music: 'town',
    warps: [3, 4].map((x) => ({ x, y: 7, to: 'aldea', tx: dOrrin.x, ty: dOrrin.y + 1, dir: 0 })),
    signs: {},
    npcs: [orrin, kaelCab],
  },
  santuario: {
    name: 'SANTUARIO DEL ALBA', rows: toRows(santG), music: 'shrine',
    warps: [3, 4].map((x) => ({ x, y: 7, to: 'aldea', tx: dSanta.x, ty: dSanta.y + 1, dir: 0 })),
    signs: {},
    npcs: [
      nurse,
      {
        id: 'peregrina', x: 1, y: 5, dir: 0, look: 'girl',
        async talk(api) {
          await api.say('PEREGRINA: Se dice que ocho Guardianes protegen los ocho Santuarios de Éteria. Este es el primero de mi viaje.');
        },
      },
    ],
  },
  tienda: {
    name: 'EMPORIO BROTE', rows: toRows(tiendaG), music: 'town',
    warps: [3, 4].map((x) => ({ x, y: 7, to: 'aldea', tx: dTienda.x, ty: dTienda.y + 1, dir: 0 })),
    signs: {},
    npcs: [
      clerk,
      {
        id: 'cliente', x: 6, y: 6, dir: 1, look: 'boy',
        async talk(api) {
          await api.say('CLIENTE: Los Sigilos Finos tienen una zona de resonancia más grande... pero cuestan el triple.');
        },
      },
    ],
  },
  ruta1: {
    name: 'RUTA 1', rows: toRows(rG), music: 'route', encounters: GRASS1,
    warps: [
      ...[9, 10].map((x) => ({ x, y: 33, to: 'aldea', tx: x + 1, ty: 1, dir: 3 })),
      ...[9, 10].map((x) => ({
        x, y: 1,
        async script(api) {
          await api.say(['Más allá, el sendero desciende hacia CIUDAD ALBA, donde aguarda la Guardiana SYLVA...', '★ FIN DEL PROTOTIPO v0.1 ★\nLa campaña continuará en el Acto I: Ciudad Alba. Puedes seguir explorando, entrenando y completando misiones.']);
          await api.walk('player', 0, 2);
        },
      })),
    ],
    signs: { '11,31': 'RUTA 1\n↓ Aldea Brote\n↑ Ciudad Alba' },
    items: [
      { id: 'r1_pocion', x: 3, y: 18, item: 'pocion', n: 1 },
      { id: 'r1_sigilos', x: 16, y: 30, item: 'sigilo', n: 3 },
      { id: 'r1_medallon', x: 17, y: 7, item: 'medallon', n: 1 },
      { id: 'r1_antidoto', x: 4, y: 9, item: 'antidoto', n: 1 },
    ],
    npcs: [
      {
        id: 'teo', x: 13, y: 28, dir: 1, look: 'kid',
        trainer: {
          name: 'NIÑO TEO', sight: 4, reward: 60, team: [{ sp: 'alitu', lv: 3 }, { sp: 'chispin', lv: 3 }],
          intro: 'TEO: ¡Nuestras miradas se cruzaron! ¡Eso significa combate!', win: 'TEO: ¡Uf! Mis Ecos necesitan entrenar más.', after: 'TEO: ¡La próxima vez te gano!',
        },
      },
      {
        id: 'lia', x: 5, y: 20, dir: 2, look: 'girl',
        trainer: {
          name: 'APRENDIZ LÍA', sight: 5, reward: 90, team: [{ sp: 'roquin', lv: 4 }, { sp: 'polilux', lv: 4 }],
          intro: 'LÍA: ¡Soy aprendiz de Escucha-ecos! ¡Veamos qué tal te va!', win: 'LÍA: ¡Increíble! Tienes un Vínculo muy fuerte.', after: 'LÍA: Los Ecos de Umbra son raros por aquí. ¡Busca por la hierba!',
        },
      },
      {
        id: 'velo1', x: 9, y: 4, dir: 0, look: 'velo',
        trainer: {
          name: 'RECLUTA DEL VELO', sight: 3, reward: 200, vanish: true,
          team: [{ sp: 'polilux', lv: 5 }, { sp: 'roquin', lv: 5 }],
          intro: 'RECLUTA: ¡Alto! La Orden del Velo Gris requisa esta ruta. Los Ecos no deberían ser "vinculados": deben guardar silencio.',
          win: 'RECLUTA: ¡Bah! El Archivista Morvane sabrá de esto... Ciudad Alba arderá en silencio.', after: '',
        },
      },
    ],
  },
};

export const MAP_ORDER = ['aldea', 'casa', 'cabana', 'santuario', 'tienda', 'ruta1'];
