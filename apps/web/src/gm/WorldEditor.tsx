import type { World } from '@pnp-engine/shared';
import { useEffect, useRef, useState } from 'react';
import { Glyph } from '../components/Glyph';
import { useAction, useToast } from '../components/ui';
import { downloadJson, safeFileName } from '../lib/files';
import { request, type GameSocket } from '../lib/socket';
import { useThemePreview } from '../lib/theme';
import type { WorldRepository } from '../lib/worlds';
import { CharacterTemplateEditor } from './editors/CharacterTemplateEditor';
import { EventTemplateEditor } from './editors/EventTemplateEditor';
import { GeneralEditor } from './editors/GeneralEditor';
import { HandoutEditor } from './editors/HandoutEditor';
import { ItemEditor } from './editors/ItemEditor';
import { MapEditor } from './editors/MapEditor';
import { NpcEditor } from './editors/NpcEditor';
import { QuestEditor } from './editors/QuestEditor';
import { RelationEditor } from './editors/RelationEditor';
import { StageEditor } from './editors/StageEditor';
import { ThemeEditor } from './editors/ThemeEditor';

type TabId =
  | 'general'
  | 'items'
  | 'characters'
  | 'npcs'
  | 'maps'
  | 'relations'
  | 'stages'
  | 'quests'
  | 'handouts'
  | 'events'
  | 'theme';

export interface EditorProps {
  world: World;
  update: (recipe: (draft: World) => void) => void;
}

export function WorldEditor({
  initial,
  repository,
  isLive,
  socket,
  onClose,
}: {
  initial: World;
  repository: WorldRepository;
  isLive: boolean;
  socket?: GameSocket | undefined;
  onClose: () => void;
}) {
  const [world, setWorld] = useState(initial);
  const [tab, setTab] = useState<TabId>('general');
  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  const latest = useRef(world);
  useThemePreview(world.theme);
  const run = useAction();
  const toast = useToast();

  const update = (recipe: (draft: World) => void) => {
    setWorld((current) => {
      const draft = structuredClone(current);
      recipe(draft);
      latest.current = draft;
      return draft;
    });
    setSaveState('dirty');
  };

  // Automatisch speichern, kurz nachdem die letzte Änderung erfolgt ist.
  useEffect(() => {
    if (saveState !== 'dirty') return undefined;
    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        await repository.save(latest.current);
        setSaveState((state) => (state === 'saving' ? 'saved' : state));
      } catch (error) {
        setSaveState('error');
        toast(error instanceof Error ? error.message : 'Speichern fehlgeschlagen.', 'error');
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [saveState, world, repository, toast]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saveState === 'dirty' || saveState === 'saving') event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  const props: EditorProps = { world, update };
  const groups: {
    label: string;
    entries: { id: TabId; label: string; glyph: string; count?: number }[];
  }[] = [
    {
      label: 'Welt',
      entries: [
        { id: 'general', label: 'Überblick & Regeln', glyph: 'book' },
        { id: 'theme', label: 'Darstellung', glyph: 'quill' },
      ],
    },
    {
      label: 'Figuren',
      entries: [
        {
          id: 'characters',
          label: 'Spielfiguren',
          glyph: 'hero',
          count: world.characterTemplates.length,
        },
        { id: 'npcs', label: 'NPCs', glyph: 'mask', count: world.npcs.length },
        { id: 'relations', label: 'Beziehungen', glyph: 'network', count: world.relations.length },
      ],
    },
    {
      label: 'Schauplätze',
      entries: [{ id: 'maps', label: 'Karten & Orte', glyph: 'map', count: world.maps.length }],
    },
    {
      label: 'Handlung',
      entries: [
        {
          id: 'stages',
          label: world.theme.stageLabel || 'Kapitel',
          glyph: 'scroll',
          count: world.stages.length,
        },
        { id: 'quests', label: 'Quests', glyph: 'quill', count: world.quests.length },
        { id: 'handouts', label: 'Handouts', glyph: 'book', count: world.handouts.length },
        { id: 'events', label: 'Ereignisse', glyph: 'bolt', count: world.eventTemplates.length },
      ],
    },
    {
      label: 'Ausrüstung',
      entries: [{ id: 'items', label: 'Gegenstände', glyph: 'bag', count: world.items.length }],
    },
  ];

  return (
    <div className="world-editor">
      <div className="editor-head">
        <button
          type="button"
          className="ghost"
          onClick={async () => {
            if (saveState === 'dirty' || saveState === 'saving')
              await repository.save(latest.current).catch(() => undefined);
            onClose();
          }}
        >
          ← Welten
        </button>
        <h1>{world.name}</h1>
        <span className={`save-state save-${saveState}`}>
          {saveState === 'saved'
            ? '✓ gespeichert'
            : saveState === 'saving'
              ? 'speichert …'
              : saveState === 'dirty'
                ? '● Änderungen'
                : '⚠ nicht gespeichert'}
        </span>
        <div className="row">
          {isLive && socket ? (
            <button
              type="button"
              className="accent"
              title="Neue Items, Orte, NPCs usw. in die laufende Runde übernehmen. Spielstände bleiben erhalten."
              onClick={() =>
                run(async () => {
                  await repository.save(latest.current);
                  setSaveState('saved');
                  await request(socket, (s, ack) =>
                    s.emit('command', { type: 'WORLD_UPDATE', world: latest.current }, ack),
                  );
                }, 'In die laufende Runde übernommen.')
              }
            >
              In laufende Runde übernehmen
            </button>
          ) : null}
          <button
            type="button"
            className="ghost"
            onClick={() => downloadJson(`${safeFileName(world.name)}.pnpworld.json`, world)}
          >
            Exportieren
          </button>
        </div>
      </div>
      <nav className="editor-nav" aria-label="Bereiche der Welt">
        {groups.map((group) => (
          <div key={group.label} className="editor-nav-group">
            <span className="editor-nav-label">{group.label}</span>
            {group.entries.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className={tab === entry.id ? 'editor-nav-item active' : 'editor-nav-item'}
                aria-current={tab === entry.id ? 'page' : undefined}
                onClick={() => setTab(entry.id)}
              >
                <Glyph name={entry.glyph} size={18} />
                <span className="grow">{entry.label}</span>
                {entry.count !== undefined ? (
                  <span className="editor-nav-count">{entry.count}</span>
                ) : null}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="editor-body">
        {tab === 'general' ? <GeneralEditor {...props} /> : null}
        {tab === 'items' ? <ItemEditor {...props} /> : null}
        {tab === 'characters' ? <CharacterTemplateEditor {...props} /> : null}
        {tab === 'npcs' ? <NpcEditor {...props} /> : null}
        {tab === 'maps' ? <MapEditor {...props} /> : null}
        {tab === 'relations' ? <RelationEditor {...props} /> : null}
        {tab === 'stages' ? <StageEditor {...props} /> : null}
        {tab === 'quests' ? <QuestEditor {...props} /> : null}
        {tab === 'theme' ? <ThemeEditor {...props} /> : null}
        {tab === 'handouts' ? <HandoutEditor {...props} /> : null}
        {tab === 'events' ? <EventTemplateEditor {...props} /> : null}
      </div>
    </div>
  );
}
