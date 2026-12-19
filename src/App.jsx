import { useCallback, useEffect, useRef, useState } from 'react';
import StageCanvas from './scenes/StageCanvas';
import Preloader from './ui/Preloader';
import Captions from './ui/Captions';
import Controls from './ui/Controls';
import LoginPanel from './ui/LoginPanel';
import AccessOverlay from './ui/AccessOverlay';
import Welcome from './ui/Welcome';
import Fallback from './ui/Fallback';
import { TIERS, detectTier, webglAvailable } from './lib/quality';
import { audio } from './lib/audio';
import { login, signup } from './lib/auth';
import { resetStage } from './lib/stage';
import {
  buildIntro, skipIntro, startStorm, stopStorm, accessGranted, accessDenied, enterWelcome, leaveWelcome,
} from './lib/timeline';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const [quality, setQuality] = useState(detectTier);
  const [fallback, setFallback] = useState(() => !webglAvailable());
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState('boot'); // boot | intro | gate | granted | welcome
  const [caption, setCaption] = useState(null);
  const [overlay, setOverlay] = useState(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const [user, setUser] = useState(null);
  const [muted, setMuted] = useState(audio.muted);
  const tl = useRef(null);

  useEffect(() => audio.subscribe(setMuted), []);
  useEffect(() => () => stopStorm(), []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFallback(true), []);
  const onSlow = useCallback(() => {
    setQuality((q) => (q.name === 'high' ? TIERS.medium : TIERS.low));
  }, []);

  const toGate = useCallback(() => {
    setPhase((p) => (p === 'intro' ? 'gate' : p));
    startStorm();
  }, []);

  const startIntro = useCallback(() => {
    tl.current?.kill();
    stopStorm();
    setCaption(null);
    setOverlay(null);
    tl.current = buildIntro({
      onCaption: setCaption,
      onGate: toGate,
      onComplete: () => setCaption(null),
    });
    setPhase('intro');
    tl.current.play(0);
  }, [toGate]);

  const onStart = useCallback(
    (sound) => {
      audio.init();
      audio.setMuted(!sound);
      startIntro();
    },
    [startIntro],
  );

  const onSkip = () => {
    audio.click();
    skipIntro(tl.current, { onCaption: setCaption, onComplete: toGate });
    toGate();
  };

  const onReplay = () => {
    audio.click();
    resetStage();
    startIntro();
  };

  const onAuth = async (mode, data) => {
    setBusy(true);
    const res = mode === 'login' ? await login(data.email, data.password) : await signup(data);
    setBusy(false);
    if (res.ok) {
      stopStorm();
      setUser(res.user);
      setPhase('granted');
      setOverlay({ kind: 'granted' });
      accessGranted();
      await sleep(2300);
      setOverlay(null);
      setPhase('welcome');
      enterWelcome();
    } else {
      setOverlay({ kind: 'denied', detail: res.reason });
      setShake((n) => n + 1);
      accessDenied();
      await sleep(1900);
      setOverlay(null);
    }
    return res;
  };

  const onLogout = () => {
    audio.click();
    leaveWelcome();
    setUser(null);
    setPhase('gate');
    startStorm();
  };

  return (
    <div className="app" data-phase={phase} data-quality={quality.name}>
      {fallback ? <Fallback /> : <StageCanvas quality={quality} onReady={onReady} onSlow={onSlow} onFail={onFail} />}
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <div className="ui">
        <Captions text={caption} />
        <LoginPanel visible={phase === 'gate'} busy={busy} onAuth={onAuth} shake={shake} />
        {phase === 'welcome' && <Welcome user={user} onLogout={onLogout} />}
        {phase !== 'boot' && (
          <Controls phase={phase} muted={muted} onToggleSound={() => audio.toggle()} onSkip={onSkip} onReplay={onReplay} />
        )}
      </div>

      <AccessOverlay kind={overlay?.kind} detail={overlay?.detail} />
      {phase === 'boot' && <Preloader ready={ready} failed={fallback} onStart={onStart} />}
    </div>
  );
}
