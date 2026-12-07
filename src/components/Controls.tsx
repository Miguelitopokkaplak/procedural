import { useEffect, useRef, useState } from 'react';
import { Input } from '../game/engine.js';

type Dir = 'up' | 'down' | 'left' | 'right';
const ANY_INPUT = Input as unknown as { down: (k: string) => void; up: (k: string) => void };

/** Cruceta virtual: acepta deslizar el dedo entre direcciones, sin retraso (touchstart/touchmove/touchend). */
function DPad() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Dir | null>(null);
  const cur = useRef<Dir | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = (d: Dir | null) => {
      if (cur.current === d) return;
      if (cur.current) ANY_INPUT.up(cur.current);
      cur.current = d;
      if (d) ANY_INPUT.down(d);
      setActive(d);
    };
    const calc = (cx: number, cy: number): Dir | null => {
      const r = el.getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2);
      const dy = cy - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < r.width * 0.09) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    };
    const ts = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      set(calc(t.clientX, t.clientY));
    };
    const te = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length === 0) set(null);
      else set(calc(e.touches[0].clientX, e.touches[0].clientY));
    };
    let mouse = false;
    const md = (e: MouseEvent) => {
      mouse = true;
      set(calc(e.clientX, e.clientY));
    };
    const mm = (e: MouseEvent) => mouse && set(calc(e.clientX, e.clientY));
    const mu = () => {
      mouse = false;
      set(null);
    };
    el.addEventListener('touchstart', ts, { passive: false });
    el.addEventListener('touchmove', ts, { passive: false });
    el.addEventListener('touchend', te, { passive: false });
    el.addEventListener('touchcancel', te, { passive: false });
    el.addEventListener('mousedown', md);
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', ts);
      el.removeEventListener('touchend', te);
      el.removeEventListener('touchcancel', te);
      el.removeEventListener('mousedown', md);
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('mouseup', mu);
      set(null);
    };
  }, []);

  const arm = (d: Dir) => (active === d ? 'bg-amber-300 text-slate-900' : 'bg-slate-700 text-slate-300');
  return (
    <div
      ref={ref}
      className="relative touch-none select-none"
      style={{ width: 'var(--dpad)', height: 'var(--dpad)', WebkitTapHighlightColor: 'transparent' }}
    >
      <div className={`absolute left-1/3 top-0 flex h-1/3 w-1/3 items-start justify-center rounded-t-xl pt-1 text-xl ${arm('up')}`}>▲</div>
      <div className={`absolute bottom-0 left-1/3 flex h-1/3 w-1/3 items-end justify-center rounded-b-xl pb-1 text-xl ${arm('down')}`}>▼</div>
      <div className={`absolute left-0 top-1/3 flex h-1/3 w-1/3 items-center justify-start rounded-l-xl pl-2 text-xl ${arm('left')}`}>◀</div>
      <div className={`absolute right-0 top-1/3 flex h-1/3 w-1/3 items-center justify-end rounded-r-xl pr-2 text-xl ${arm('right')}`}>▶</div>
      <div className="absolute left-1/3 top-1/3 h-1/3 w-1/3 bg-slate-700">
        <div className="m-auto mt-[28%] h-[44%] w-[44%] rounded-full bg-slate-800" />
      </div>
    </div>
  );
}

function PressButton({
  k, label, className, style,
}: {
  k: string;
  label: string;
  className: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let mouse = false;
    const down = (e: Event) => {
      e.preventDefault();
      ANY_INPUT.down(k);
      setOn(true);
    };
    const up = (e: Event) => {
      e.preventDefault();
      ANY_INPUT.up(k);
      setOn(false);
    };
    const md = (e: MouseEvent) => {
      mouse = true;
      down(e);
    };
    const mu = (e: MouseEvent) => {
      if (mouse) up(e);
      mouse = false;
    };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', md);
    window.addEventListener('mouseup', mu);
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', up);
      el.removeEventListener('mousedown', md);
      window.removeEventListener('mouseup', mu);
    };
  }, [k]);
  return (
    <button
      ref={ref}
      type="button"
      style={{ ...style, WebkitTapHighlightColor: 'transparent' }}
      className={`touch-none select-none font-black shadow-lg transition-transform ${on ? 'scale-90 brightness-125' : ''} ${className}`}
    >
      {label}
    </button>
  );
}

export default function Controls() {
  return (
    <div
      className="relative flex w-full flex-1 items-center justify-between px-5 pb-3"
      style={{ ['--dpad' as string]: 'min(40vw, 22dvh, 170px)', ['--btn' as string]: 'min(21vw, 11dvh, 84px)' }}
    >
      <DPad />
      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-3">
        <PressButton k="menu" label="MENÚ" className="rounded-full bg-slate-600 px-4 py-2 text-xs tracking-widest text-slate-100" />
      </div>
      <div className="relative" style={{ width: 'calc(var(--btn) * 2.1)', height: 'calc(var(--btn) * 1.9)' }}>
        <PressButton
          k="b"
          label="B"
          className="absolute bottom-0 left-0 rounded-full bg-rose-700 text-2xl text-rose-100"
          style={{ width: 'var(--btn)', height: 'var(--btn)' }}
        />
        <PressButton
          k="a"
          label="A"
          className="absolute right-0 top-0 rounded-full bg-emerald-600 text-2xl text-emerald-50"
          style={{ width: 'calc(var(--btn) * 1.1)', height: 'calc(var(--btn) * 1.1)' }}
        />
      </div>
    </div>
  );
}
