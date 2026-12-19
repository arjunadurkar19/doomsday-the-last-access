export default function Captions({ text }) {
  return (
    <div className="captions" aria-live="polite">
      {text && (
        <p key={text} className="caption">
          <span>{text}</span>
        </p>
      )}
    </div>
  );
}
