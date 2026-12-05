declare const __PAGES_BUILD__: boolean;

/**
 * Pages-Build: läuft statisch (z. B. auf GitHub Pages) ohne Server.
 * Dort sind die Editoren offline nutzbar (Speicher im Browser), und Spieler
 * werden zur Adresse des Spielservers im WLAN weitergeleitet.
 *
 * Hintergrund: Eine HTTPS-Seite darf keine unverschlüsselte Verbindung zu
 * http://192.168.x.x aufbauen (Mixed Content). Eine Weiterleitung dorthin ist
 * dagegen erlaubt – dann liefert der Server dieselbe App selbst aus.
 */
export const IS_PAGES_BUILD: boolean = typeof __PAGES_BUILD__ !== 'undefined' && __PAGES_BUILD__;

export const SERVER_ADDRESS_KEY = 'pnp-engine:server-address';

export function normalizeServerAddress(input: string): string | undefined {
  let value = input.trim();
  if (!value) return undefined;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  try {
    const url = new URL(value);
    if (!url.port && url.protocol === 'http:') url.port = '3000';
    return `${url.protocol}//${url.host}`;
  } catch {
    return undefined;
  }
}
