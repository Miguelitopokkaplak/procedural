import { useCallback, useEffect, useRef, useState } from 'react';
import { boot, shutdown } from '../game/main.js';
import { Game, subscribe, toggleMute, togglePause, setPause } from '../game/engine.js';
import Controls from './Controls';

type Modal = { mode: 'export'; text: string } | { mode: 'import'; cb: (t: string) => boolean } | null;
const G: any = Game;

export default function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState({ muted: false, paused: false });
  const [modal, setModal] = useState<Modal>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const wasPaused = useRef(false);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    boot(c);
    const unsub = subscribe((s: any) => setStatus(s));
    G.ui.openExport = (t: string) => {
      wasPaused.current = G.status.paused;
      setPause(true);
      setText(t);
      setMsg('');
      setModal({ mode: 'export', text: t });
    };
    G.ui.openImport = (cb: (t: string) => boolean) => {
      wasPaused.current = G.status.paused;
      setPause(true);
      setText('');
      setMsg('');
      setModal({ mode: 'import', cb });
    };
    // bloqueo de orientación vertical (en Android/Capacitor además se fija en el manifiesto)
    const lock = () => {
      const o: any = screen.orientation;
      if (o && o.lock) o.lock('portrait').catch(() => {});
    };
    window.addEventListener('touchstart', lock, { once: true });
    return () => {
      unsub();
      shutdown();
    };
  }, []);

  const close = useCallback(() => {
    setModal(null);
    if (!wasPaused.current) setPause(false);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg('¡Copiado al portapapeles!');
    } catch {
      const ta = document.getElementById('save-text') as HTMLTextAreaElement | null;
      if (ta) {
        ta.select();
        document.execCommand('copy');
        setMsg('Copiado (selecciona y copia si no funciona).');
      }
    }
  };
  const download = () => {
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'eteria-partida.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const doImport = () => {
    if (modal && modal.mode === 'import') {
      const ok = modal.cb(text);
      if (ok) {
        setModal(null);
        setPause(false);
      } else setMsg('Texto de partida no válido o corrupto.');
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col items-center bg-[#14121c] text-white select-none" style={{ touchAction: 'none' }}>
      {/* Barra superior: pausa y silencio */}
      <div className="flex h-9 w-full max-w-[520px] items-center justify-between px-3">
        <span className="text-[11px] font-bold tracking-[0.25em] text-amber-300">ÉTERIA</span>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={status.muted ? 'Activar sonido' : 'Silenciar'}
            onClick={toggleMute}
            className="rounded-md bg-slate-700 px-3 py-1 text-sm active:bg-slate-500"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M3 9v6h4l5 4V5L7 9H3z" />
              {status.muted ? (
                <path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" strokeWidth="2" fill="none" />
              ) : (
                <path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="2" fill="none" />
              )}
            </svg>
          </button>
          <button
            type="button"
            aria-label={status.paused ? 'Continuar' : 'Pausar'}
            onClick={togglePause}
            className="rounded-md bg-slate-700 px-3 py-1 text-sm active:bg-slate-500"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              {status.paused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Pantalla del juego: proporción fija 160x192 */}
      <div
        className="relative overflow-hidden rounded-md border-4 border-slate-700 bg-black shadow-2xl"
        style={{ aspectRatio: '160 / 192', height: 'min(calc(100vw * 1.2 - 8px), calc(100dvh - 36px - 210px))', maxWidth: '100vw' }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" style={{ imageRendering: 'pixelated' }} />
      </div>

      <Controls />

      {/* Aviso en horizontal */}
      <div className="landscape-warn pointer-events-none fixed inset-0 z-40 hidden items-center justify-center bg-black/90 text-center text-sm">
        <div>
          <div className="mb-2 text-4xl">📱</div>
          Gira el dispositivo a vertical
          <br />
          para jugar a ÉTERIA
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-xl border-2 border-amber-300 bg-slate-900 p-4 shadow-2xl">
            <h2 className="mb-1 text-sm font-bold tracking-widest text-amber-300">
              {modal.mode === 'export' ? 'EXPORTAR PARTIDA' : 'IMPORTAR PARTIDA'}
            </h2>
            <p className="mb-2 text-xs text-slate-300">
              {modal.mode === 'export'
                ? 'Copia este texto y guárdalo en un lugar seguro (notas, correo...). Sirve como copia de seguridad.'
                : 'Pega aquí el texto de tu partida exportada.'}
            </p>
            <textarea
              id="save-text"
              value={text}
              readOnly={modal.mode === 'export'}
              onChange={(e) => setText(e.target.value)}
              placeholder="ETERIA1:..."
              className="h-32 w-full resize-none rounded-md border border-slate-600 bg-slate-950 p-2 font-mono text-[10px] text-emerald-300 outline-none"
              onFocus={(e) => modal.mode === 'export' && e.currentTarget.select()}
            />
            {msg && <p className="mt-1 text-xs text-amber-200">{msg}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {modal.mode === 'export' ? (
                <>
                  <button onClick={copy} className="flex-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold active:bg-emerald-500">
                    Copiar
                  </button>
                  <button onClick={download} className="flex-1 rounded-md bg-sky-600 px-3 py-2 text-xs font-bold active:bg-sky-500">
                    Descargar .txt
                  </button>
                </>
              ) : (
                <button onClick={doImport} className="flex-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold active:bg-emerald-500">
                  Importar
                </button>
              )}
              <button onClick={close} className="flex-1 rounded-md bg-slate-600 px-3 py-2 text-xs font-bold active:bg-slate-500">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
