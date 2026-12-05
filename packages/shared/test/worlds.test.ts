import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  createSession,
  normalizeWorld,
  projectForPlayer,
  projectForScreen,
  type Actor,
  type Command,
  type Session,
  type World,
} from '../src/index.js';

const directory = resolve(import.meta.dirname, '../../../worlds');
const files = readdirSync(directory).filter((name) => name.endsWith('.pnpworld.json'));

function load(name: string): World {
  return normalizeWorld(JSON.parse(readFileSync(resolve(directory, name), 'utf8')));
}

function run(session: Session, actor: Actor, command: Command): Session {
  let counter = 0;
  const result = applyCommand(session, actor, command, {
    now: 1_000,
    random: () => 0.5,
    createId: (prefix) => `${prefix}_${++counter}`,
  });
  if (!result.ok) throw new Error(result.error);
  return result.session;
}

describe('Mitgelieferte Welten', () => {
  it('es gibt mindestens zwei Beispielwelten', () => {
    expect(files.length).toBeGreaterThanOrEqual(2);
  });

  for (const file of files) {
    it(`${file}: alle Verweise zeigen auf vorhandene Einträge`, () => {
      const world = load(file);
      const itemIds = new Set(world.items.map((item) => item.id));
      const npcIds = new Set(world.npcs.map((npc) => npc.id));
      const mapIds = new Set(world.maps.map((map) => map.id));
      const questIds = new Set(world.quests.map((quest) => quest.id));
      const handoutIds = new Set(world.handouts.map((handout) => handout.id));
      const attributeIds = new Set(world.attributes.map((attribute) => attribute.id));

      for (const template of world.characterTemplates) {
        for (const stack of template.startingItems) expect(itemIds).toContain(stack.itemId);
        for (const id of Object.keys(template.attributes)) expect(attributeIds).toContain(id);
      }
      for (const map of world.maps) {
        const locationIds = new Set(map.locations.map((location) => location.id));
        for (const location of map.locations) {
          for (const id of location.connections) expect(locationIds).toContain(id);
          for (const stack of location.loot) expect(itemIds).toContain(stack.itemId);
          if (location.linkedMapId) expect(mapIds).toContain(location.linkedMapId);
        }
      }
      for (const npc of world.npcs) if (npc.mapId) expect(mapIds).toContain(npc.mapId);
      for (const quest of world.quests) {
        if (quest.giverNpcId) expect(npcIds).toContain(quest.giverNpcId);
        for (const stack of quest.rewardItems) expect(itemIds).toContain(stack.itemId);
      }
      for (const stage of world.stages) {
        if (stage.mapId) expect(mapIds).toContain(stage.mapId);
        if (stage.handoutId) expect(handoutIds).toContain(stage.handoutId);
        for (const id of stage.questIds) expect(questIds).toContain(id);
      }
      for (const template of world.eventTemplates)
        if (template.spec.kind === 'check' && template.spec.attributeId)
          expect(attributeIds).toContain(template.spec.attributeId);
    });
  }

  it('Sternenkrone lässt sich Akt für Akt durchspielen', () => {
    const world = load('siegel-der-sternenkrone.pnpworld.json');
    expect(world.theme.stageLabel).toBe('Akt');
    expect(world.stages.length).toBeGreaterThanOrEqual(3);
    let session = createSession(world, { now: 0, createId: (p) => `${p}_${Math.random()}` });
    const [hero] = Object.values(session.characters);
    session = run(
      session,
      { role: 'system' },
      { type: 'PLAYER_JOIN', playerId: 'p1', token: 't1', name: 'Anna', characterId: hero!.id },
    );
    const gm: Actor = { role: 'gm' };
    for (const stage of world.stages) {
      session = run(session, gm, { type: 'STAGE_START', stageId: stage.id });
      expect(session.activeStageId).toBe(stage.id);
      if (stage.mapId) expect(session.activeMapId).toBe(stage.mapId);
      for (const id of stage.questIds) expect(session.quests[id]?.status).toBe('active');
      expect(projectForScreen(session).stage?.title).toBe(stage.title);
    }
    const player = projectForPlayer(session, 'p1');
    expect(player?.role).toBe('player');
    if (player?.role === 'player') expect(player.quests.length).toBeGreaterThan(3);
  });
});
