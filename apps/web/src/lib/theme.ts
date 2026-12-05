import type { WorldTheme } from '@pnp-engine/shared';
import { createContext, useContext, useEffect } from 'react';

/** Schriftfamilien der wählbaren Schriften (alle lokal eingebunden). */
const DISPLAY_FONTS: Record<WorldTheme['displayFont'], string> = {
  grenze: "'Grenze Gotisch', 'Palatino Linotype', serif",
  unifraktur: "'UnifrakturMaguntia', 'Grenze Gotisch', serif",
  uncial: "'Uncial Antiqua', 'Palatino Linotype', serif",
  cinzel: "'Cinzel', 'Palatino Linotype', serif",
  macondo: "'Macondo', 'Palatino Linotype', serif",
  garamond: "'EB Garamond', 'Palatino Linotype', serif",
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};
const BODY_FONTS: Record<WorldTheme['bodyFont'], string> = {
  alegreya: "'Alegreya', 'Palatino Linotype', Georgia, serif",
  garamond: "'EB Garamond', 'Palatino Linotype', Georgia, serif",
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

type Vars = Record<string, string>;

/** Farbpaletten als Satz von CSS-Variablen (Fresko ist der Standard aus styles.css). */
const PALETTES: Record<WorldTheme['palette'], Vars> = {
  fresko: {},
  pergament: {
    '--putz': '#efe4cc',
    '--putz-hell': '#f7efdd',
    '--putz-dunkel': '#dccba6',
    '--pergament': '#f8f0dc',
    '--tinte': '#35261a',
    '--tinte-weich': '#6b5640',
    '--lapis': '#5a3e22',
    '--lapis-tief': '#3a2716',
    '--lapis-hell': '#7a5a36',
    '--zinnober': '#8a2a1a',
    '--zinnober-hell': '#a63a26',
    '--ocker': '#a87d3a',
    '--rotbraun': '#6a3a1e',
    '--linie': '#b5a07a',
    '--tafel': 'rgb(250 243 228 / 80%)',
    '--tafel-voll': 'rgb(250 243 228 / 95%)',
    '--feld': 'rgb(255 250 240 / 85%)',
  },
  nacht: {
    '--putz': '#1b1a22',
    '--putz-hell': '#2a2733',
    '--putz-dunkel': '#121118',
    '--pergament': '#2d2a36',
    '--tinte': '#ece2cc',
    '--tinte-weich': '#b3a68c',
    '--lapis': '#7f9be0',
    '--lapis-tief': '#0e0d14',
    '--lapis-hell': '#9db3ea',
    '--zinnober': '#b8432a',
    '--zinnober-hell': '#d0573a',
    '--ocker': '#c9a24a',
    '--gruenerde': '#7fa06f',
    '--rotbraun': '#d9a46e',
    '--linie': '#4d4859',
    '--tafel': 'rgb(38 36 47 / 85%)',
    '--tafel-voll': 'rgb(45 42 54 / 96%)',
    '--feld': 'rgb(18 17 24 / 75%)',
  },
  wald: {
    '--putz': '#dfe3cc',
    '--putz-hell': '#ecefdc',
    '--putz-dunkel': '#c7cdac',
    '--pergament': '#f1f2e2',
    '--tinte': '#1f2a1a',
    '--tinte-weich': '#4f5a40',
    '--lapis': '#2f5a33',
    '--lapis-tief': '#1b3320',
    '--lapis-hell': '#4a7a4c',
    '--zinnober': '#9a4a1a',
    '--zinnober-hell': '#b55e26',
    '--ocker': '#c08a2a',
    '--gruenerde': '#4f7a3a',
    '--rotbraun': '#6a4a1a',
    '--linie': '#9aa27a',
    '--tafel': 'rgb(241 242 226 / 80%)',
    '--tafel-voll': 'rgb(241 242 226 / 95%)',
    '--feld': 'rgb(250 251 240 / 85%)',
  },
  eis: {
    '--putz': '#e3e7ea',
    '--putz-hell': '#eef1f3',
    '--putz-dunkel': '#c9d0d6',
    '--pergament': '#f3f5f7',
    '--tinte': '#1d2731',
    '--tinte-weich': '#4f5d6b',
    '--lapis': '#2c4f73',
    '--lapis-tief': '#18293d',
    '--lapis-hell': '#46709c',
    '--zinnober': '#8a2f3a',
    '--zinnober-hell': '#a6404c',
    '--ocker': '#8f9ba6',
    '--gruenerde': '#4f7a6a',
    '--rotbraun': '#4a3a5a',
    '--linie': '#a3adb6',
    '--tafel': 'rgb(245 248 250 / 80%)',
    '--tafel-voll': 'rgb(245 248 250 / 95%)',
    '--feld': 'rgb(255 255 255 / 85%)',
  },
  glut: {
    '--putz': '#1a1412',
    '--putz-hell': '#2a201c',
    '--putz-dunkel': '#100c0b',
    '--pergament': '#2e2420',
    '--tinte': '#f0dccb',
    '--tinte-weich': '#b9a090',
    '--lapis': '#e6884a',
    '--lapis-tief': '#0d0908',
    '--lapis-hell': '#f0a06a',
    '--zinnober': '#c43a1f',
    '--zinnober-hell': '#dc4f2f',
    '--ocker': '#d9972b',
    '--gruenerde': '#8aa05a',
    '--rotbraun': '#e0a47a',
    '--linie': '#4d3a32',
    '--tafel': 'rgb(40 30 26 / 85%)',
    '--tafel-voll': 'rgb(46 36 32 / 96%)',
    '--feld': 'rgb(16 12 11 / 75%)',
  },
};

const MANAGED = new Set<string>(['--fraktur', '--buch', '--basis']);
for (const vars of Object.values(PALETTES)) for (const key of Object.keys(vars)) MANAGED.add(key);
['--lapis', '--lapis-tief', '--lapis-hell', '--zinnober', '--zinnober-hell'].forEach((key) =>
  MANAGED.add(key),
);

function shade(hex: string, factor: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) =>
    Math.round(factor >= 0 ? channel + (255 - channel) * factor : channel * (1 + factor)),
  );
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export function themeVariables(theme: WorldTheme, withPalette = true): Vars {
  const vars: Vars = {
    '--fraktur': DISPLAY_FONTS[theme.displayFont],
    '--buch': BODY_FONTS[theme.bodyFont],
    '--basis': `${theme.baseFontSize}px`,
    ...(withPalette ? PALETTES[theme.palette] : {}),
  };
  if (theme.primaryColor) {
    vars['--lapis'] = theme.primaryColor;
    vars['--lapis-tief'] = shade(theme.primaryColor, -0.45);
    vars['--lapis-hell'] = shade(theme.primaryColor, 0.25);
  }
  if (theme.accentColor) {
    vars['--zinnober'] = theme.accentColor;
    vars['--zinnober-hell'] = shade(theme.accentColor, 0.15);
  }
  return vars;
}

/** Wendet die Darstellung einer Welt auf die ganze Seite an (und räumt beim Verlassen auf). */
export function useWorldTheme(theme: WorldTheme | undefined, withPalette = true): void {
  const key = theme ? JSON.stringify(theme) : '';
  useEffect(() => {
    const root = document.documentElement;
    for (const name of MANAGED) root.style.removeProperty(name);
    if (!key) return undefined;
    const parsed = JSON.parse(key) as WorldTheme;
    const vars = themeVariables(parsed, withPalette);
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    if (withPalette)
      root.style.colorScheme = ['nacht', 'glut'].includes(parsed.palette) ? 'dark' : 'light';
    return () => {
      for (const name of MANAGED) root.style.removeProperty(name);
      root.style.colorScheme = '';
    };
  }, [key, withPalette]);
}

/** Der Welteditor meldet hierüber seine Darstellung, damit die Spielleitung sie sofort sieht. */
export const ThemePreviewContext = createContext<(theme: WorldTheme | undefined) => void>(
  () => undefined,
);

export function useThemePreview(theme: WorldTheme): void {
  const setPreview = useContext(ThemePreviewContext);
  const key = JSON.stringify(theme);
  useEffect(() => {
    setPreview(JSON.parse(key) as WorldTheme);
  }, [key, setPreview]);
  useEffect(() => () => setPreview(undefined), [setPreview]);
}
