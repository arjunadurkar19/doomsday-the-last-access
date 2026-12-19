export default function AccessOverlay({ kind, detail }) {
  if (!kind) return null;
  const ok = kind === 'granted';
  return (
    <div className={'access ' + (ok ? 'ok' : 'no')} role="alert">
      <div className="access-scan" />
      <div className="access-box">
        <small>{ok ? 'IDENTITY VERIFIED' : detail || 'AUTHENTICATION FAILED'}</small>
        <h2 data-text={ok ? 'ACCESS GRANTED' : 'ACCESS DENIED'}>{ok ? 'ACCESS GRANTED' : 'ACCESS DENIED'}</h2>
        <div className="access-bars">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ animationDelay: i * 0.03 + 's' }} />
          ))}
        </div>
        <small>{ok ? 'OPENING VAULT 07 …' : 'THIS ATTEMPT HAS BEEN LOGGED'}</small>
      </div>
    </div>
  );
}
