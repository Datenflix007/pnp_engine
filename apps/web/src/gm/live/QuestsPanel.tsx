import { QUEST_STATUS_LABELS, emptyQuestProgress, type QuestStatus } from '@pnp-engine/shared';
import type { LiveProps } from '../LiveView';

const STATUS_ORDER: QuestStatus[] = ['hidden', 'active', 'completed', 'failed'];

export function QuestsPanel({ session, act }: LiveProps) {
  const quests = session.world.quests;
  const characters = Object.values(session.characters);
  if (quests.length === 0)
    return (
      <p className="muted">
        Diese Welt hat keine Quests. Lege sie in der Vorbereitung unter „Quests“ an.
      </p>
    );

  const rank: Record<QuestStatus, number> = { active: 0, hidden: 1, completed: 2, failed: 3 };
  const statusOf = (id: string) => (session.quests[id] ?? emptyQuestProgress()).status;
  const sorted = [...quests].sort((a, b) => rank[statusOf(a.id)] - rank[statusOf(b.id)]);

  return (
    <div className="quest-list">
      {sorted.map((quest) => {
        const progress = session.quests[quest.id] ?? emptyQuestProgress();
        const giver = quest.giverNpcId
          ? session.world.npcs.find((npc) => npc.id === quest.giverNpcId)
          : undefined;
        const hasReward = quest.rewardGold > 0 || quest.rewardItems.length > 0;
        return (
          <article
            key={quest.id}
            className={`quest-card ${progress.status}${quest.main ? ' main' : ''}`}
          >
            <h3>
              {quest.main ? '⚜' : '✦'} {quest.title}
            </h3>
            <p className="quest-meta">
              {QUEST_STATUS_LABELS[progress.status]}
              {giver ? ` · von ${giver.portrait} ${giver.name}` : ''}
            </p>
            <div className="quest-status-row">
              {STATUS_ORDER.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={progress.status === status ? 'chip active' : 'chip'}
                  onClick={() => void act({ type: 'QUEST_SET_STATUS', questId: quest.id, status })}
                >
                  {QUEST_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
            <ul>
              {quest.objectives.map((objective) => {
                const done = progress.done.includes(objective.id);
                const revealed = !objective.hidden || progress.revealed.includes(objective.id);
                return (
                  <li
                    key={objective.id}
                    className={done ? 'done' : revealed ? '' : 'hidden-objective'}
                  >
                    <label className="objective-toggle">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={(event) =>
                          void act({
                            type: 'QUEST_OBJECTIVE',
                            questId: quest.id,
                            objectiveId: objective.id,
                            done: event.target.checked,
                          })
                        }
                      />
                      {objective.text}
                      {objective.optional ? <em className="muted"> (optional)</em> : null}
                    </label>
                    {objective.hidden && !revealed && !done ? (
                      <button
                        type="button"
                        className="link-button small"
                        onClick={() =>
                          void act(
                            {
                              type: 'QUEST_OBJECTIVE',
                              questId: quest.id,
                              objectiveId: objective.id,
                              revealed: true,
                            },
                            'Ziel aufgedeckt',
                          )
                        }
                      >
                        aufdecken
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {quest.gmNotes ? <p className="hint-box small">{quest.gmNotes}</p> : null}
            {hasReward ? (
              progress.rewarded ? (
                <p className="quest-meta">Belohnung vergeben.</p>
              ) : (
                <button
                  type="button"
                  className="accent small"
                  disabled={characters.length === 0}
                  onClick={() =>
                    void act(
                      {
                        type: 'QUEST_REWARD',
                        questId: quest.id,
                        characterIds: characters.map((character) => character.id),
                      },
                      'Belohnung verteilt',
                    )
                  }
                >
                  Belohnung an alle Helden (
                  {quest.rewardGold > 0 ? `${quest.rewardGold} ${session.world.currencyName}` : ''}
                  {quest.rewardGold > 0 && quest.rewardItems.length ? ' + ' : ''}
                  {quest.rewardItems.length ? `${quest.rewardItems.length} Gegenst.` : ''})
                </button>
              )
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
