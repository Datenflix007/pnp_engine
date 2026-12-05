import {
  THEME_BODY_FONTS,
  THEME_BODY_FONT_LABELS,
  THEME_DISPLAY_FONTS,
  THEME_DISPLAY_FONT_LABELS,
  THEME_PALETTES,
  THEME_PALETTE_LABELS,
  THEME_SCREEN_BACKGROUNDS,
  THEME_SCREEN_BACKGROUND_LABELS,
  type WorldTheme,
} from '@pnp-engine/shared';
import { ImageField } from '../../components/fields';
import { Initial } from '../../components/Glyph';
import { Field, NumberInput, Select, TextInput } from '../../components/ui';
import { themeVariables } from '../../lib/theme';
import type { EditorProps } from '../WorldEditor';

export function ThemeEditor({ world, update }: EditorProps) {
  const theme = world.theme;
  const set = (patch: Partial<WorldTheme>) =>
    update((draft) => void (draft.theme = { ...draft.theme, ...patch }));

  return (
    <div className="theme-editor">
      <section className="card">
        <h2>Darstellung</h2>
        <p className="muted">
          Gilt für Spielleitung, Handys und Leinwand, sobald mit dieser Welt gespielt wird. Während
          du hier bearbeitest, siehst du die Wirkung sofort.
        </p>
        <div className="form-grid">
          <Field label="Überschriften">
            <Select
              value={theme.displayFont}
              options={THEME_DISPLAY_FONTS.map((value) => ({
                value,
                label: THEME_DISPLAY_FONT_LABELS[value],
              }))}
              onChange={(displayFont) => set({ displayFont })}
            />
          </Field>
          <Field label="Fließtext">
            <Select
              value={theme.bodyFont}
              options={THEME_BODY_FONTS.map((value) => ({
                value,
                label: THEME_BODY_FONT_LABELS[value],
              }))}
              onChange={(bodyFont) => set({ bodyFont })}
            />
          </Field>
          <Field label="Grundschriftgröße (px)" hint="14–22; größer hilft am Tisch.">
            <NumberInput
              value={theme.baseFontSize}
              min={14}
              max={22}
              onChange={(baseFontSize) =>
                set({ baseFontSize: Math.min(22, Math.max(14, Math.round(baseFontSize))) })
              }
            />
          </Field>
          <Field label="Bezeichnung für Abschnitte" hint="z. B. Kapitel, Akt, Episode">
            <TextInput value={theme.stageLabel} onChange={(stageLabel) => set({ stageLabel })} />
          </Field>
        </div>

        <h3>Farbpalette</h3>
        <div className="palette-grid">
          {THEME_PALETTES.map((palette) => {
            const vars = themeVariables({ ...theme, palette, accentColor: '', primaryColor: '' });
            const swatch = (name: string, fallback: string) => vars[name] ?? fallback;
            return (
              <button
                type="button"
                key={palette}
                className={theme.palette === palette ? 'palette active' : 'palette'}
                onClick={() => set({ palette })}
                style={{
                  background: swatch('--putz', '#e6d9bf'),
                  color: swatch('--tinte', '#2b2018'),
                }}
              >
                <span className="swatches">
                  {['--lapis', '--zinnober', '--ocker', '--gruenerde'].map((name) => (
                    <i
                      key={name}
                      style={{
                        background: swatch(
                          name,
                          {
                            '--lapis': '#1f3a6e',
                            '--zinnober': '#a8321f',
                            '--ocker': '#c08a2a',
                            '--gruenerde': '#5c7752',
                          }[name] ?? '#000',
                        ),
                      }}
                    />
                  ))}
                </span>
                {THEME_PALETTE_LABELS[palette]}
              </button>
            );
          })}
        </div>

        <h3>Eigene Farben</h3>
        <div className="row wrap">
          <label className="checkbox">
            <input
              type="color"
              value={theme.primaryColor || '#1f3a6e'}
              onChange={(event) => set({ primaryColor: event.target.value })}
            />
            Hauptfarbe (Überschriften, Auswahl)
          </label>
          {theme.primaryColor ? (
            <button type="button" className="ghost small" onClick={() => set({ primaryColor: '' })}>
              Palette verwenden
            </button>
          ) : null}
        </div>
        <div className="row wrap">
          <label className="checkbox">
            <input
              type="color"
              value={theme.accentColor || '#a8321f'}
              onChange={(event) => set({ accentColor: event.target.value })}
            />
            Akzentfarbe (Knöpfe, Hervorhebungen)
          </label>
          {theme.accentColor ? (
            <button type="button" className="ghost small" onClick={() => set({ accentColor: '' })}>
              Palette verwenden
            </button>
          ) : null}
        </div>

        <h3>Leinwand</h3>
        <div className="form-grid">
          <Field label="Hintergrund">
            <Select
              value={theme.screenBackground}
              options={THEME_SCREEN_BACKGROUNDS.map((value) => ({
                value,
                label: THEME_SCREEN_BACKGROUND_LABELS[value],
              }))}
              onChange={(screenBackground) => set({ screenBackground })}
            />
          </Field>
        </div>
        {theme.screenBackground === 'bild' ? (
          <ImageField
            label="Hintergrundbild der Leinwand"
            value={theme.screenImageUrl}
            maxSize={1920}
            onChange={(screenImageUrl) =>
              update((draft) => {
                if (screenImageUrl) draft.theme.screenImageUrl = screenImageUrl;
                else delete draft.theme.screenImageUrl;
              })
            }
          />
        ) : null}
      </section>

      <section className="card theme-preview">
        <h2>Vorschau</h2>
        <div className="with-initial">
          <Initial letter={world.name.charAt(0) || 'W'} size={64} />
          <h1>{world.name}</h1>
        </div>
        <p>{world.description || 'So sieht Fließtext in dieser Welt aus.'}</p>
        <div className="row wrap">
          <button type="button">Hauptaktion</button>
          <button type="button" className="accent">
            Auswahl
          </button>
          <button type="button" className="secondary">
            Nebenaktion
          </button>
          <span className="chip active">aktiv</span>
          <span className="chip">Chip</span>
        </div>
        <p className="hint-box">Hinweise und Notizen erscheinen so.</p>
      </section>
    </div>
  );
}
