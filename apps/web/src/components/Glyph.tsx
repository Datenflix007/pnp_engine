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
  // Maske (NPC)
  mask: 'M4 5 C8 7 16 7 20 5 C20 13 17 19 12 20 C7 19 4 13 4 5 Z M8 11 C9 10 10 10 11 11 M13 11 C14 10 15 10 16 11 M9.5 15 C11 16.5 13 16.5 14.5 15',
  // Blitz (Ereignis)
  bolt: 'M13 3 L5 14 H11 L10 21 L19 9 H13 Z',
  // Netz
  network:
    'M6 6 a2 2 0 1 0 .01 0 M18 6 a2 2 0 1 0 .01 0 M12 18 a2 2 0 1 0 .01 0 M7.5 7.5 L11 16 M16.5 7.5 L13 16 M8 6 H16',
  // Einladen (QR)
  invite:
    'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H16 M18 14 H20 V16 M14 18 V20 H17 M20 19 V20 M7 7 h.01 M17 7 h.01 M7 17 h.01',
  // Zahnrad
  gear: 'M12 9 a3 3 0 1 0 .01 0 M12 3 V5.5 M12 18.5 V21 M3 12 H5.5 M18.5 12 H21 M5.6 5.6 L7.4 7.4 M16.6 16.6 L18.4 18.4 M5.6 18.4 L7.4 16.6 M16.6 7.4 L18.4 5.6',
  // Auge
  eye: 'M2.5 12 C5 7 8.5 5 12 5 C15.5 5 19 7 21.5 12 C19 17 15.5 19 12 19 C8.5 19 5 17 2.5 12 Z M12 9.5 a2.5 2.5 0 1 0 .01 0',
  eyeOff:
    'M3 3 L21 21 M10.5 6 C11 5.9 11.5 5 12 5 C15.5 5 19 7 21.5 12 C20.8 13.4 20 14.6 19 15.6 M6.6 6.6 C4.9 7.8 3.5 9.6 2.5 12 C5 17 8.5 19 12 19 C13.7 19 15.3 18.5 16.8 17.6',
  // Gruppe bewegen
  walk: 'M13 4 a1.8 1.8 0 1 0 .01 0 M10 21 L12 15 L14.5 17 V21 M9 10 L12 8 L15 11 L18 12 M12 8 L11 14',
  hourglass:
    'M6 3 H18 M6 21 H18 M7 3 C7 9 12 10 12 12 C12 14 7 15 7 21 M17 3 C17 9 12 10 12 12 C12 14 17 15 17 21 M9 18 H15',
  vote: 'M4 12 H20 V20 H4 Z M8 12 L10 4 H16 L15 12 M11 8 L12.5 9.5 L15 6.5',
  close: 'M6 6 L18 18 M18 6 L6 18',
  plus: 'M12 5 V19 M5 12 H19',
  minus: 'M5 12 H19',
  chevron: 'M8 10 L12 14 L16 10',
  check: 'M5 12.5 L10 17 L19 7',
  play: 'M7 5 L19 12 L7 19 Z',
  more: 'M6 12 h.01 M12 12 h.01 M18 12 h.01',
  save: 'M5 4 H16 L19 7 V20 H5 Z M8 4 V9 H15 V4 M8 20 V14 H16 V20',
  stop: 'M6 6 H18 V18 H6 Z',
  door: 'M7 21 V4 H17 V21 M4 21 H20 M14 12 h.01',
  coin: 'M12 4 a8 8 0 1 0 .01 0 M12 7.5 V16.5 M14.5 9.5 C14 8.5 13 8 12 8 C10.5 8 9.5 8.8 9.5 10 C9.5 12.5 14.5 11.5 14.5 14 C14.5 15.2 13.5 16 12 16 C11 16 10 15.5 9.5 14.5',
  heart:
    'M12 20 C6 16 3.5 12.5 3.5 9.2 C3.5 6.6 5.5 4.8 7.8 4.8 C9.6 4.8 11 5.8 12 7.3 C13 5.8 14.4 4.8 16.2 4.8 C18.5 4.8 20.5 6.6 20.5 9.2 C20.5 12.5 18 16 12 20 Z',
  scroll:
    'M7 4 H18 C19 4 20 5 20 6 C20 7 19 8 18 8 H16 V18 C16 19.5 15 20.5 13.5 20.5 H5 C6.5 20.5 7 19.5 7 18 Z M4 6 C4 5 5 4 7 4 M10 11 H13 M10 14 H13',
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
