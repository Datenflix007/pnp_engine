import { useEffect, useState } from 'react';

type FsDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void>;
};
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

function currentElement(): Element | null {
  const doc = document as FsDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function fullscreenSupported(): boolean {
  const element = document.documentElement as FsElement;
  return Boolean(element.requestFullscreen ?? element.webkitRequestFullscreen);
}

export async function toggleFullscreen(): Promise<void> {
  const doc = document as FsDocument;
  const element = document.documentElement as FsElement;
  try {
    if (currentElement()) await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
    else
      await (element.requestFullscreen?.({ navigationUI: 'hide' }) ??
        element.webkitRequestFullscreen?.());
  } catch {
    // Manche Browser verweigern Vollbild ohne direkte Nutzeraktion – dann bleibt alles, wie es ist.
  }
}

export function useIsFullscreen(): boolean {
  const [active, setActive] = useState(() => Boolean(currentElement()));
  useEffect(() => {
    const update = () => setActive(Boolean(currentElement()));
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      document.removeEventListener('webkitfullscreenchange', update);
    };
  }, []);
  return active;
}

/** Schaltet die ganze Seite in den Vollbildmodus. Auf dem iPhone (kein Vollbild für Webseiten) unsichtbar. */
export function FullscreenButton({ className = 'icon-button' }: { className?: string }) {
  const active = useIsFullscreen();
  if (!fullscreenSupported()) return null;
  const label = active ? 'Vollbild beenden' : 'Vollbild';
  return (
    <button
      type="button"
      className={`${className} fullscreen-button`}
      title={`${label} (F11)`}
      aria-label={label}
      onClick={() => void toggleFullscreen()}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d={
            active
              ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'
              : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'
          }
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
