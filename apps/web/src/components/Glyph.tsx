/** Kleine Strichzeichnungen im Holzschnitt-Duktus für Navigation und Bedienleisten. */
const PATHS: Record<string, string> = {
  // Wappenschild
  hero: 'M12 3 L19 5.5 V11 C19 15.5 16 18.8 12 21 C8 18.8 5 15.5 5 11 V5.5 Z M12 7 V17 M8.5 10.5 H15.5',
  // Beutel
  bag: 'M8 7 C8 4.5 16 4.5 16 7 M7 8 H17 L18.5 19 C18.6 20 17.9 21 16.8 21 H7.2 C6.1 21 5.4 20 5.5 19 Z M10 11 C10 13 14 13 14 11',
  // Kartenrolle
  map: 'M4 6 L9 4 L15 6 L20 4 V18 L15 20 L9 18 L4 20 Z M9 4 V18 M15 6 V20',
  // Spruchband
  chat: 'M4 6 H20 V15 H11 L7 19 V15 H4 Z M8 9.5 H16 M8 12 H13',
  // Würfel
  die: 'M5 5 H19 V19 H5 Z M9 9 h.01 M15 9 h.01 M12 12 h.01 M9 15 h.01 M15 15 h.01',
  // Gewölbe/Leinwand
  screen:
    'M4 20 V10 C4 6 8 3 12 3 C16 3 20 6 20 10 V20 Z M8 20 V12 C8 9.5 10 8 12 8 C14 8 16 9.5 16 12 V20',
  // Schriftrolle/Feder
  quill: 'M19 4 C13 5 8 10 6 18 L5 20 M19 4 C18 9 14 13 9 15 M10 11 L14 12',
  // Buch mit Lesezeichen
  book: 'M5 4 H17 C18 4 19 5 19 6 V20 H7 C6 20 5 19 5 18 Z M5 18 C5 17 6 16 7 16 H19 M14 4 V10 L15.5 8.8 L17 10 V4',
  // Figur
  figure: 'M12 4 a2.5 2.5 0 1 0 0.01 0 M8 21 L9.5 12 H14.5 L16 21 M7 12 H17',
};

export function Glyph({ name, size = 20 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name] ?? ''} />
    </svg>
  );
}

/** Buchmalerei-Initiale: Goldbuchstabe auf Lapisfeld mit Rankenzier. */
export function Initial({ letter, size = 56 }: { letter: string; size?: number }) {
  return (
    <span
      className="initial"
      style={{ width: size, height: size, fontSize: size * 0.78 }}
      aria-hidden="true"
    >
      <svg className="initial-vine" viewBox="0 0 40 40" preserveAspectRatio="none">
        <path d="M3 37 C10 30 6 24 12 20 C17 17 14 10 20 6 M37 3 C31 9 34 15 28 19 C23 22 27 29 21 34" />
        <circle cx="12" cy="20" r="1.6" />
        <circle cx="28" cy="19" r="1.6" />
        <circle cx="20" cy="6" r="1.3" />
        <circle cx="21" cy="34" r="1.3" />
      </svg>
      <span className="initial-letter">{letter}</span>
    </span>
  );
}
