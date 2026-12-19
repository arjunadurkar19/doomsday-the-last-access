import { useEffect, useMemo, useRef, useState } from 'react';
import { DEMO, strength, validators } from '../lib/auth';
import { audio } from '../lib/audio';

const Eye = ({ off }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" aria-hidden="true">
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M3 3l18 18" />}
  </svg>
);

function Field({ id, index, label, type = 'text', value, onChange, onBlur, error, autoComplete, toggle, shown, onToggle, children, ...rest }) {
  return (
    <div className={'field' + (error ? ' bad' : '') + (value ? ' has' : '')}>
      <label htmlFor={id}>
        <em>{index}</em> {label}
      </label>
      <div className="field-box">
        <input
          id={id} name={id} type={toggle ? (shown ? 'text' : 'password') : type} value={value}
          onChange={(e) => onChange(e.target.value)} onBlur={onBlur} autoComplete={autoComplete}
          aria-invalid={!!error} aria-describedby={error ? id + '-err' : undefined}
          spellCheck={false} autoCapitalize="off" {...rest}
        />
        {toggle && (
          <button type="button" className="eye" onClick={onToggle} aria-label={shown ? 'Hide passcode' : 'Show passcode'} aria-pressed={shown}>
            <Eye off={shown} />
          </button>
        )}
      </div>
      {children}
      <p className="err" id={id + '-err'} role={error ? 'alert' : undefined}>{error || '\u00a0'}</p>
    </div>
  );
}

export default function LoginPanel({ visible, busy, onAuth, shake }) {
  const [mode, setMode] = useState('login');
  const [v, setV] = useState({ codename: '', email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState({});
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [serverErr, setServerErr] = useState('');
  const panel = useRef();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('doomsday.remember');
      if (saved) setV((s) => ({ ...s, email: saved }));
    } catch { /* ignore */ }
  }, []);

  // pointer-reactive specular highlight + tilt
  useEffect(() => {
    const el = panel.current;
    if (!el) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      el.style.setProperty('--rx', (-ny * 2.2).toFixed(2) + 'deg');
      el.style.setProperty('--ry', (nx * 3).toFixed(2) + 'deg');
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const rules = useMemo(
    () =>
      mode === 'login'
        ? { email: validators.email, password: validators.password }
        : { codename: validators.codename, email: validators.email, password: validators.newPassword, confirm: validators.confirm },
    [mode],
  );
  const errors = useMemo(() => {
    const out = {};
    Object.entries(rules).forEach(([k, fn]) => {
      const m = fn(v[k], v);
      if (m) out[k] = m;
    });
    return out;
  }, [rules, v]);
  const showErr = (k) => (touched[k] ? errors[k] : '');
  const set = (k) => (val) => {
    setServerErr('');
    setV((s) => ({ ...s, [k]: val }));
  };
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  const switchMode = (m) => {
    if (m === mode || busy) return;
    audio.click();
    setMode(m);
    setTouched({});
    setServerErr('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setTouched(Object.fromEntries(Object.keys(rules).map((k) => [k, true])));
    if (Object.keys(errors).length) {
      audio.denied();
      return;
    }
    audio.click();
    try {
      if (remember) localStorage.setItem('doomsday.remember', v.email.trim());
      else localStorage.removeItem('doomsday.remember');
    } catch { /* ignore */ }
    const res = await onAuth(mode, v);
    if (res && !res.ok) setServerErr(res.reason);
  };

  const fillDemo = () => {
    audio.click();
    setMode('login');
    setV((s) => ({ ...s, email: DEMO.email, password: DEMO.password }));
    setTouched({});
    setServerErr('');
  };

  const str = strength(v.password);
  const strLabel = ['TOO WEAK', 'WEAK', 'FAIR', 'STRONG', 'HARDENED'][str];

  return (
    <aside ref={panel} className={'gate' + (visible ? ' in' : '') + (shake ? ' shake' : '')} aria-label="Authentication">
      <div className="gate-spine" aria-hidden="true">
        <span>NODE 07 // LAST ACCESS PROTOCOL</span>
      </div>
      <div className="gate-sheen" aria-hidden="true" />
      <i className="bolt tl" /><i className="bolt br" /><i className="bolt bl" />

      <header className="gate-head">
        <small>VAULT TERMINAL <b>07</b></small>
        <h2>{mode === 'login' ? 'AUTHENTICATE' : 'ENLIST OPERATOR'}</h2>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>ACCESS</button>
          <button role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => switchMode('signup')}>ENLIST</button>
        </div>
      </header>

      <form onSubmit={submit} noValidate>
        {mode === 'signup' && (
          <Field id="codename" index="01" label="CODENAME" value={v.codename} onChange={set('codename')} onBlur={blur('codename')} error={showErr('codename')} autoComplete="nickname" maxLength={20} placeholder="e.g. NIGHTFALL" />
        )}
        <Field id="email" index={mode === 'login' ? '01' : '02'} label="IDENTIFIER" type="email" inputMode="email" value={v.email} onChange={set('email')} onBlur={blur('email')} error={showErr('email')} autoComplete="username" placeholder="operator@doomsday.io" />
        <Field id="password" index={mode === 'login' ? '02' : '03'} label="PASSCODE" toggle shown={show} onToggle={() => setShow((s) => !s)} value={v.password} onChange={set('password')} onBlur={blur('password')} error={showErr('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••">
          {mode === 'signup' && (
            <div className="meter" aria-live="polite">
              {[0, 1, 2, 3].map((i) => (<i key={i} className={i < str ? 'on s' + str : ''} />))}
              <span>{v.password ? strLabel : 'MIN 8 · LETTERS + NUMBERS'}</span>
            </div>
          )}
        </Field>
        {mode === 'signup' && (
          <Field id="confirm" index="04" label="CONFIRM PASSCODE" toggle shown={show} onToggle={() => setShow((s) => !s)} value={v.confirm} onChange={set('confirm')} onBlur={blur('confirm')} error={showErr('confirm')} autoComplete="new-password" placeholder="••••••••" />
        )}

        {mode === 'login' && (
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <i /> REMEMBER THIS TERMINAL
          </label>
        )}

        <p className={'server-err' + (serverErr ? ' on' : '')} role="alert">{serverErr ? '⚠ ' + serverErr : ''}</p>

        <button className="submit" type="submit" disabled={busy} onMouseEnter={() => audio.hover()}>
          <span>{busy ? 'VERIFYING…' : mode === 'login' ? 'REQUEST ACCESS' : 'CREATE CLEARANCE'}</span>
          <i aria-hidden="true" />
        </button>
      </form>

      <footer className="gate-foot">
        <button type="button" className="demo" onClick={fillDemo}>
          <b>DEMO</b> {DEMO.email} · {DEMO.password} <u>AUTOFILL</u>
        </button>
        <p>Demo authentication · data stays in this browser</p>
      </footer>
    </aside>
  );
}
