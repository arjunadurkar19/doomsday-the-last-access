import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { stage } from '../lib/stage';

export default function Welcome({ user, onLogout }) {
  const root = useRef();

  useLayoutEffect(() => {
    const q = gsap.utils.selector(root.current);
    const tl = gsap.timeline({ delay: 0.15 });
    gsap.set(q('.vd-l'), { xPercent: 0 });
    gsap.set(q('.vd-r'), { xPercent: 0 });
    tl.from(q('.vault-wheel'), { scale: 0.6, opacity: 0, duration: 0.6, ease: 'back.out(1.6)' })
      .to(q('.vault-wheel'), { rotation: 540, duration: 1.8, ease: 'power3.inOut' }, 0.3)
      .to(q('.vault-lock'), { scaleX: 0, duration: 0.5, stagger: 0.08, ease: 'power2.in' }, 0.9)
      .to(stage, { shake: 0.7, duration: 0.15 }, 2.0)
      .to(stage, { shake: 0, duration: 0.9 }, 2.15)
      .to(q('.vault-wheel'), { scale: 1.25, opacity: 0, duration: 0.5 }, 2.0)
      .to(q('.vd-l'), { xPercent: -102, duration: 2, ease: 'power3.inOut' }, 2.1)
      .to(q('.vd-r'), { xPercent: 102, duration: 2, ease: 'power3.inOut' }, 2.1)
      .fromTo(q('.vault-beam'), { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 0, duration: 1.8, ease: 'power2.out' }, 2.1)
      .set(q('.vault'), { pointerEvents: 'none' }, 4.2)
      .from(q('.w-in'), { y: 34, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, 3.3);
    return () => tl.kill();
  }, []);

  const now = new Date();
  const stamp = now.toISOString().slice(0, 19).replace('T', ' ') + ' UTC';

  return (
    <section className="welcome" ref={root}>
      <div className="vault" aria-hidden="true">
        <div className="vd vd-l"><i /><i /><i /></div>
        <div className="vd vd-r"><i /><i /><i /></div>
        <div className="vault-beam" />
        <svg className="vault-wheel" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="92" className="o" />
          <circle cx="100" cy="100" r="70" className="o2" />
          {[0, 45, 90, 135].map((a) => (
            <rect key={a} x="94" y="8" width="12" height="184" transform={`rotate(${a} 100 100)`} className="spoke" />
          ))}
          <circle cx="100" cy="100" r="24" className="hub" />
          <circle cx="100" cy="100" r="8" className="core" />
        </svg>
        {[0, 1, 2, 3].map((i) => (<b key={i} className={'vault-lock l' + i} />))}
      </div>

      <div className="w-body">
        <p className="w-in eyebrow">CLEARANCE Ω-7 · VAULT 07 UNSEALED</p>
        <h2 className="w-in">WELCOME, <span>{user?.codename || 'OPERATOR'}</span></h2>
        <p className="w-in lead">The last door is open. Everything behind it is yours — until the sky breaks again.</p>
        <ul className="w-in stats">
          <li><small>VAULT INTEGRITY</small><b>99.98%</b></li>
          <li><small>DIMENSIONAL LINK</small><b>STABLE</b></li>
          <li><small>SESSION</small><b>{stamp}</b></li>
        </ul>
        <div className="w-in w-actions">
          <button className="btn-prime" onClick={onLogout}><span>SEAL VAULT &amp; LOG OUT</span></button>
        </div>
      </div>
    </section>
  );
}
