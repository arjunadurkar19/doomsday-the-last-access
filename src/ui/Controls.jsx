import { audio } from '../lib/audio';

const Icon = ({ muted }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
  </svg>
);

export default function Controls({ phase, muted, onToggleSound, onSkip, onReplay, soundReady }) {
  return (
    <div className="hud">
      {phase === 'intro' && (
        <button className="hud-btn skip" onClick={onSkip}>
          SKIP INTRO <i>▸▸</i>
        </button>
      )}
      {(phase === 'gate' || phase === 'welcome') && (
        <button className="hud-btn" onClick={onReplay}>
          <i>↺</i> REPLAY INTRO
        </button>
      )}
      <button
        className="hud-btn icon"
        onClick={() => { onToggleSound(); if (muted) audio.click(); }}
        aria-pressed={!muted}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        title={muted ? 'Sound off' : 'Sound on'}
      >
        <Icon muted={muted} />
        <span className="hud-label">{muted ? 'SOUND OFF' : 'SOUND ON'}</span>
      </button>
    </div>
  );
}
