import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const LINES = ['CALIBRATING OPTICS', 'COMPILING SHADERS', 'MOUNTING OBSIDIAN CORE', 'SEALING VAULT 07', 'LINK ESTABLISHED'];

export default function Preloader({ ready, failed, onStart }) {
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const bar = useRef();
  const root = useRef();
  const val = useRef({ v: 0 });

  useEffect(() => {
    // eased fake progress that waits at 92% until the 3D scene really compiled
    const t = gsap.to(val.current, { v: 92, duration: 2.6, ease: 'power2.out', onUpdate: () => setPct(Math.round(val.current.v)) });
    return () => t.kill();
  }, []);

  useEffect(() => {
    if (!(ready || failed)) return;
    gsap.to(val.current, {
      v: 100, duration: 0.6, ease: 'power1.inOut',
      onUpdate: () => setPct(Math.round(val.current.v)),
      onComplete: () => setDone(true),
    });
  }, [ready, failed]);

  const line = LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];

  const start = (sound) => {
    gsap.to(root.current, { opacity: 0, duration: 0.9, ease: 'power2.inOut', onComplete: () => onStart(sound) });
  };

  return (
    <div className="preloader" ref={root} role="status" aria-live="polite">
      <div className="pre-grid" />
      <div className="pre-core">
        <svg className="pre-emblem" viewBox="0 0 120 140" aria-hidden="true">
          <path d="M60 6 104 26 100 84 60 130 20 84 16 26Z" />
          <path className="e" d="M34 54l22 6-2 8-20-6zM86 54l-22 6 2 8 20-6z" />
          <path d="M60 6v124" opacity=".35" />
        </svg>
        <h1 className="pre-title">DOOMSDAY</h1>
        <p className="pre-sub">THE LAST ACCESS</p>
        <div className="pre-bar" aria-hidden="true">
          <i ref={bar} style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div className="pre-meta">
          <span>{done ? 'SYSTEM READY' : line}</span>
          <b>{String(pct).padStart(3, '0')}%</b>
        </div>
        <div className={'pre-actions' + (done ? ' on' : '')}>
          <button className="btn-prime" onClick={() => start(true)} disabled={!done}>
            <span>INITIATE SEQUENCE</span>
          </button>
          <button className="btn-ghost" onClick={() => start(false)} disabled={!done}>
            CONTINUE WITHOUT SOUND
          </button>
        </div>
        {failed && <p className="pre-warn">3D renderer unavailable — running in compatibility mode.</p>}
      </div>
    </div>
  );
}
