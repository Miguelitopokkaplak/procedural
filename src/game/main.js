// main.js — Arranque del juego: título, nueva partida, continuar, importar.
import { startEngine, stopEngine, replaceAll, pushScene, Game, say, choice, fadeTo, setFade, setMute } from './engine.js';
import { TitleScene } from './menus.js';
import { Overworld } from './overworld.js';
import { newGameState, loadGame, importSave } from './save.js';
import { rect, W, H } from './renderer.js';
import * as Audio from './audio.js';

class IntroScene {
  constructor() {
    this.t = 0;
    this.transparent = false;
  }
  update(dt) {
    this.t += dt;
  }
  draw() {
    rect(0, 0, W, H, '#14121c');
    for (let i = 0; i < 60; i++) {
      const x = (i * 47) % W, y = (i * 29) % H;
      if (Math.floor(this.t * 1.5 + i) % 4) rect(x, y, 1, 1, '#ffffff', 0.5);
    }
    const r = 22 + Math.sin(this.t) * 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + this.t * 0.4;
      rect(80 + Math.cos(a) * r - 3, 60 + Math.sin(a) * r - 3, 6, 6, ['#e8542c', '#3f7fdc', '#4aa84e', '#e5b814', '#a07c50', '#5cc7d8', '#7449b8', '#e9c36a'][k]);
    }
    rect(76, 56, 8, 8, '#fff7c8');
  }
}

export async function startWithState(g) {
  Game.G = g;
  setMute(!!g.opts.muted);
  const ow = new Overworld();
  Game.overworld = ow;
  ow.loadFromState();
  setFade(1);
  replaceAll(ow);
  await fadeTo(0, 0.5);
}

async function newGame() {
  const g = newGameState();
  Game.G = g;
  await fadeTo(1, 0.4);
  Audio.playMusic('shrine');
  const intro = new IntroScene();
  pushScene(intro);
  await fadeTo(0, 0.5);
  await say([
    'Hace mil años, el Primer Amanecer se rompió en ocho Ecos: Flama, Marea, Raíz, Trueno, Roca, Brisa, Umbra y Aurora.',
    'De cada Eco nació un elemento... y criaturas que cantan con él. Hoy las llamamos ECOS.',
    'En la tranquila ALDEA BROTE, un joven despierta el día de su Pacto.',
    '¿Cómo te llamas?',
  ]);
  const names = ['AZUL', 'LUNA', 'NILO', 'IRIS', 'SOL', 'BRUNO'];
  const i = await choice(names, { x: 90, y: 60 });
  g.player.name = names[i];
  g.flags.intro = 1;
  await fadeTo(1, 0.4);
  await startWithState(g);
  Game.overworld.run(async () => {
    await say(['Hoy cumples dieciséis años, {p}.', 'Tu mamá y el Mentor Orrin te esperan. ¡Es hora de empezar tu viaje!']);
  });
}

export function boot(canvas) {
  startEngine(canvas);
  Game.onLoadGame = (g) => startWithState(g);
  const cb = {
    async continue() {
      const g = loadGame();
      if (!g) {
        await say('No se encontró una partida válida. Prueba a importar una copia.');
        return;
      }
      await fadeTo(1, 0.3);
      await startWithState(g);
    },
    new: newGame,
    async import() {
      if (!Game.ui.openImport) return;
      Game.ui.openImport((txt) => {
        const g = importSave(txt);
        if (!g) return false;
        startWithState(g);
        return true;
      });
    },
  };
  replaceAll(new TitleScene(cb));
}

export function shutdown() {
  stopEngine();
}
