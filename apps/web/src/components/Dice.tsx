/** Würfelformen als kleine Umrisszeichnungen (W4 bis W100). */
const SHAPES: Record<number, string> = {
  4: 'M12 3 L21 19 H3 Z M12 3 L12 19',
  6: 'M5 5 H19 V19 H5 Z',
  8: 'M12 2.5 L20.5 12 L12 21.5 L3.5 12 Z M3.5 12 H20.5',
  10: 'M12 2.5 L20.5 10 L12 21.5 L3.5 10 Z M3.5 10 L12 14 L20.5 10 M12 14 V21.5',
  12: 'M12 2.5 L21 9 L17.5 20 H6.5 L3 9 Z M12 7 L16.5 10.5 L14.8 16 H9.2 L7.5 10.5 Z',
  20: 'M12 2 L20.7 7 V17 L12 22 L3.3 17 V7 Z M12 6.5 L17 15 H7 Z M12 2 V6.5 M3.3 7 L12 6.5 M20.7 7 L12 6.5 M7 15 L3.3 17 M17 15 L20.7 17 M7 15 L12 22 M17 15 L12 22',
  100: 'M8 3 L13.5 8 L8 17 L2.5 8 Z M16 7 L21.5 12 L16 21 L10.5 12 Z',
};

export function DieShape({
  sides,
  size = 28,
  value,
}: {
  sides: number;
  size?: number;
  value?: number | string;
}) {
  const full = SHAPES[sides] ?? SHAPES[6]!;
  // Mit Augenzahl nur der Umriss, damit die Zahl lesbar bleibt.
  const d = value === undefined ? full : (full.split(' M')[0] ?? full);
  return (
    <svg className="die-shape" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={d}
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {value !== undefined ? (
        <text
          x="12"
          y={sides === 4 ? 16.5 : 13.2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={String(value).length > 2 ? 7 : 9.5}
          fontWeight="700"
          fill="currentColor"
          stroke="none"
        >
          {value}
        </text>
      ) : null}
    </svg>
  );
}
