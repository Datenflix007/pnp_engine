interface TrackerLike {
  id: string;
  name: string;
  icon: string;
  min: number;
  max: number;
  value: number;
  clock: boolean;
  description?: string;
  public?: boolean;
}

/** Uhr mit Segmenten (wie in Blades/PbtA) als SVG. */
export function ClockFace({
  value,
  max,
  size = 44,
}: {
  value: number;
  max: number;
  size?: number;
}) {
  const segments = Math.max(1, Math.min(12, max));
  const radius = 20;
  const paths = Array.from({ length: segments }, (_, index) => {
    const start = (index / segments) * Math.PI * 2 - Math.PI / 2;
    const end = ((index + 1) / segments) * Math.PI * 2 - Math.PI / 2;
    const x1 = 22 + radius * Math.cos(start);
    const y1 = 22 + radius * Math.sin(start);
    const x2 = 22 + radius * Math.cos(end);
    const y2 = 22 + radius * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return {
      d: `M22 22 L${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`,
      filled: index < value,
    };
  });
  return (
    <svg className="clock-face" width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      {paths.map((path, index) => (
        <path key={index} d={path.d} className={path.filled ? 'seg filled' : 'seg'} />
      ))}
      <circle cx="22" cy="22" r={radius} className="clock-rim" />
    </svg>
  );
}

export function TrackerDisplay({
  tracker,
  onChange,
  large,
}: {
  tracker: TrackerLike;
  onChange?: (value: number) => void;
  large?: boolean;
}) {
  const span = tracker.max - tracker.min;
  return (
    <div
      className={`tracker${large ? ' tracker-large' : ''}${tracker.public === false ? ' tracker-secret' : ''}`}
      title={tracker.description || tracker.name}
    >
      <span className="tracker-icon">{tracker.icon}</span>
      <span className="tracker-name">
        {tracker.name}
        {tracker.public === false ? ' (geheim)' : ''}
      </span>
      {tracker.clock ? (
        <ClockFace value={tracker.value - tracker.min} max={span} size={large ? 72 : 40} />
      ) : span <= 8 ? (
        <span className="tracker-pips">
          {Array.from({ length: span }, (_, index) => (
            <span key={index} className={index < tracker.value - tracker.min ? 'pip on' : 'pip'} />
          ))}
        </span>
      ) : null}
      <strong className="tracker-value">
        {tracker.value}
        <small>/{tracker.max}</small>
      </strong>
      {onChange ? (
        <span className="tracker-buttons">
          <button
            type="button"
            className="icon-button"
            aria-label={`${tracker.name} verringern`}
            disabled={tracker.value <= tracker.min}
            onClick={() => onChange(tracker.value - 1)}
          >
            −
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`${tracker.name} erhöhen`}
            disabled={tracker.value >= tracker.max}
            onClick={() => onChange(tracker.value + 1)}
          >
            +
          </button>
        </span>
      ) : null}
    </div>
  );
}
