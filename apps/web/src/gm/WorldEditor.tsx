import type { World } from '@pnp-engine/shared';
import { useEffect, useRef, useState } from 'react';
import { Tabs, useAction, useToast } from '../components/ui';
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
  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: 'general', label: 'Allgemein' },
    { id: 'items', label: 'Items', badge: world.items.length },
    { id: 'characters', label: 'Charaktervorlagen', badge: world.characterTemplates.length },
    { id: 'npcs', label: 'NPCs', badge: world.npcs.length },
    { id: 'maps', label: 'Karten & Orte', badge: world.maps.length },
    { id: 'relations', label: 'Beziehungen', badge: world.relations.length },
    { id: 'stages', label: `${world.theme.stageLabel}`, badge: world.stages.length },
    { id: 'quests', label: 'Quests', badge: world.quests.length },
    { id: 'handouts', label: 'Handouts', badge: world.handouts.length },
    { id: 'events', label: 'Ereignisse', badge: world.eventTemplates.length },
    { id: 'theme', label: 'Darstellung' },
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
          ← Alle Welten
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
              ⟳ In laufende Runde übernehmen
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
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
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
