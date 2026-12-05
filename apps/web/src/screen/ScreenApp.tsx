import type { AnyView, PublicEvent, PublicQuest, ScreenView, ServerInfo } from '@pnp-engine/shared';
import { useEffect, useState } from 'react';
import { EVENT_ICONS } from '../components/fields';
import { MapView } from '../components/MapView';
import { Qr } from '../components/Qr';
import { TrackerDisplay } from '../components/Trackers';
import { HpBar, Portrait } from '../components/ui';
import { useRemaining } from '../lib/deadline';
import { formatSeconds } from '../lib/hooks';
import { useGameConnection } from '../lib/socket';
import { useWorldTheme } from '../lib/theme';

const SCREEN_AUTH = { role: 'screen' as const };

export function ScreenApp() {
  const connection = useGameConnection<AnyView>(SCREEN_AUTH);
  const [info, setInfo] = useState<ServerInfo>();
  useEffect(() => {
    void fetch('./api/info')
      .then((response) => response.json() as Promise<ServerInfo>)
      .then(setInfo)
      .catch(() => undefined);
  }, [connection.view?.role]);

  const joinUrl = info?.joinUrls[0] ?? window.location.origin;
  const view = connection.view;
  const theme = view && 'theme' in view ? view.theme : undefined;
  // Die Leinwand bleibt dunkel; Schriften und eigene Farben der Welt gelten trotzdem.
  useWorldTheme(theme, false);

  return (
    <main
      className="screen"
      data-bg={theme?.screenBackground ?? 'gewoelbe'}
      style={
        theme?.screenBackground === 'bild' && theme.screenImageUrl
          ? {
              backgroundImage: `linear-gradient(rgb(0 0 0 / 45%), rgb(0 0 0 / 55%)), url("${theme.screenImageUrl}")`,
            }
          : undefined
      }
      onDoubleClick={() => {
        if (!document.fullscreenElement)
          void document.documentElement.requestFullscreen?.().catch(() => undefined);
        else void document.exitFullscreen();
      }}
    >
      {!view || view.role !== 'screen' ? (
        <div className="screen-center">
          <h1 className="screen-title">PNP Engine</h1>
          <p className="screen-sub">
            {view?.role === 'idle'
              ? 'Die Runde beginnt gleich …'
              : (connection.error ?? 'Verbinde …')}
          </p>
          <Qr text={`${joinUrl}/#/play`} size={220} />
          <code className="screen-url">{joinUrl}</code>
        </div>
      ) : (
        <ScreenContent view={view} joinUrl={joinUrl} altUrls={info?.joinUrls.slice(1) ?? []} />
      )}
      <span className="screen-hint">Doppelklick: Vollbild</span>
    </main>
  );
}

function ScreenContent({
  view,
  joinUrl,
  altUrls,
}: {
  view: ScreenView;
  joinUrl: string;
  altUrls: string[];
}) {
  const { presentation } = view;
  const openEvent = view.event && view.event.status === 'open' ? view.event : undefined;
  return (
    <>
      {presentation.mode === 'lobby' ? (
        <div className="screen-lobby">
          {view.coverImageUrl ? (
            <img className="screen-cover" src={view.coverImageUrl} alt="" />
          ) : (
            <span />
          )}
          <div className="screen-lobby-text">
            <h1 className="screen-title">{view.worldName}</h1>
            {view.worldDescription ? <p className="screen-sub">{view.worldDescription}</p> : null}
            <div className="screen-party-row">
              {view.party.map((member) => (
                <div key={member.id} className="screen-hero-mini">
                  <Portrait
                    portrait={member.portrait}
                    imageUrl={member.imageUrl}
                    color={member.color}
                    size={64}
                  />
                  <strong>{member.name}</strong>
                  <small>{member.playerName}</small>
                </div>
              ))}
              {view.waitingPlayers.map((name) => (
                <div key={name} className="screen-hero-mini waiting">
                  <span className="portrait" style={{ width: 64, height: 64 }}>
                    ⏳
                  </span>
                  <strong>{name}</strong>
                  <small>wählt …</small>
                </div>
              ))}
            </div>
          </div>
          {view.lobbyOpen ? (
            <div className="screen-qr">
              <Qr text={`${joinUrl}/#/play`} size={300} />
              <p>Mit dem Handy scannen</p>
              <code className="screen-url">{joinUrl}</code>
              {altUrls.length > 0 ? (
                <p className="screen-alt-urls">
                  Klappt es nicht? Auch erreichbar unter {altUrls.join(', ')}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {presentation.mode === 'map' && view.map ? (
        <div className="screen-map">
          <h2 className="screen-caption">{view.map.name}</h2>
          <MapView
            imageUrl={view.map.imageUrl}
            aspect={view.map.aspect}
            locations={view.map.locations}
            large
            tokens={[
              ...view.party
                .filter((member) => member.locationId)
                .map((member) => ({
                  id: member.id,
                  locationId: member.locationId ?? '',
                  label: member.portrait,
                  imageUrl: member.imageUrl,
                  color: member.color,
                  title: member.name,
                  kind: 'character' as const,
                })),
              ...view.npcs
                .filter((npc) => npc.locationId)
                .map((npc) => ({
                  id: npc.id,
                  locationId: npc.locationId ?? '',
                  label: npc.portrait,
                  imageUrl: npc.imageUrl,
                  color: npc.color,
                  title: npc.name,
                  kind: 'npc' as const,
                })),
            ]}
          />
        </div>
      ) : null}

      {presentation.mode === 'handout' && view.handout ? (
        <div className="screen-handout">
          <article className={`parchment${view.handout.text ? '' : ' image-only'}`}>
            {view.handout.imageUrl && !view.handout.text ? <h1>{view.handout.title}</h1> : null}
            {view.handout.imageUrl ? <img src={view.handout.imageUrl} alt="" /> : null}
            {view.handout.text ? (
              <div className="parchment-text">
                <h1>{view.handout.title}</h1>
                <p>{view.handout.text}</p>
              </div>
            ) : null}
          </article>
        </div>
      ) : null}

      {presentation.mode === 'message' ? (
        <div className="screen-center">
          <p className="screen-message">{presentation.message}</p>
        </div>
      ) : null}

      {presentation.mode === 'event' ? (
        <div className="screen-center">
          {view.event ? (
            <ScreenEvent event={view.event} />
          ) : (
            <p className="screen-sub">Kein Ereignis.</p>
          )}
        </div>
      ) : null}

      {presentation.mode === 'party' ? (
        <div className="screen-party">
          {view.party.map((member) => (
            <article key={member.id} className="screen-hero" style={{ borderColor: member.color }}>
              <Portrait
                portrait={member.portrait}
                imageUrl={member.imageUrl}
                color={member.color}
                size={96}
              />
              <h2>{member.name}</h2>
              <p>{member.concept}</p>
              {member.hp !== undefined && member.maxHp !== undefined ? (
                <HpBar hp={member.hp} maxHp={member.maxHp} />
              ) : null}
              {member.conditions.length ? (
                <p className="muted">{member.conditions.join(' · ')}</p>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {presentation.mode === 'stage' && view.stage ? (
        <div className="screen-center screen-stage">
          <span className="screen-stage-label">
            {view.stage.label} {toRoman(view.stage.number)}
          </span>
          <h1 className="screen-title">{view.stage.title}</h1>
          <span className="screen-stage-rule" aria-hidden="true" />
          {view.stage.intro ? <p className="screen-stage-intro">{view.stage.intro}</p> : null}
        </div>
      ) : null}

      {presentation.mode === 'quests' ? <ScreenQuests quests={view.quests} /> : null}

      {presentation.mode === 'black' ? <div className="screen-black" /> : null}

      {view.trackers.length > 0 &&
      (presentation.mode === 'map' || presentation.mode === 'party') ? (
        <div className="screen-trackers">
          {view.trackers.map((tracker) => (
            <TrackerDisplay
              key={tracker.id}
              tracker={tracker}
              large={presentation.mode === 'party'}
            />
          ))}
        </div>
      ) : null}

      {openEvent && presentation.mode !== 'event' && presentation.mode !== 'black' ? (
        <EventTicker event={openEvent} />
      ) : null}
    </>
  );
}

function ScreenEvent({ event }: { event: PublicEvent }) {
  const remaining = useRemaining(event);
  const spec = event.spec;
  const total = event.pollCounts?.reduce((sum, count) => sum + count, 0) ?? 0;
  return (
    <div className="screen-event">
      <span className="screen-event-icon">{EVENT_ICONS[spec.kind]}</span>
      <h1>
        {spec.kind === 'poll' ? spec.question : spec.kind === 'timer' ? spec.label : spec.prompt}
      </h1>
      {remaining !== undefined && event.status === 'open' ? (
        <div className={`screen-countdown${remaining < 5 ? ' urgent' : ''}`}>
          {formatSeconds(remaining)}
        </div>
      ) : null}
      {spec.kind === 'poll' ? (
        <ul className="screen-poll">
          {spec.options.map((option, index) => (
            <li key={index}>
              <span>{option}</span>
              {event.pollCounts ? (
                <>
                  <span className="poll-bar">
                    <span
                      style={{
                        width: `${total ? ((event.pollCounts[index] ?? 0) / total) * 100 : 0}%`,
                      }}
                    />
                  </span>
                  <strong>{event.pollCounts[index]}</strong>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {spec.kind !== 'timer' ? (
        <p className="screen-sub">
          {event.status === 'open'
            ? `${event.responseCount} von ${event.targetCount} haben reagiert`
            : 'Beendet'}
        </p>
      ) : null}
      {event.entries ? (
        <ul className="screen-results">
          {event.entries.map((entry, index) => (
            <li
              key={index}
              className={entry.success === undefined ? '' : entry.success ? 'success' : 'failure'}
            >
              <strong>{entry.name}</strong> <span>{entry.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function EventTicker({ event }: { event: PublicEvent }) {
  const remaining = useRemaining(event);
  const spec = event.spec;
  return (
    <div className="screen-ticker">
      {EVENT_ICONS[spec.kind]}{' '}
      {spec.kind === 'poll' ? spec.question : spec.kind === 'timer' ? spec.label : spec.prompt}
      {remaining !== undefined ? <strong>{formatSeconds(remaining)}</strong> : null}
    </div>
  );
}

const ROMAN_NUMERALS: [number, string][] = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
function toRoman(value: number): string {
  let rest = value;
  let out = '';
  for (const [amount, glyph] of ROMAN_NUMERALS)
    while (rest >= amount) {
      out += glyph;
      rest -= amount;
    }
  return out || String(value);
}

function ScreenQuests({ quests }: { quests: PublicQuest[] }) {
  if (quests.length === 0)
    return (
      <div className="screen-center">
        <p className="screen-sub">Noch keine Aufträge.</p>
      </div>
    );
  return (
    <div className="screen-quests">
      <h1 className="screen-caption">Questbuch</h1>
      <div className="screen-quest-grid">
        {quests.map((quest) => (
          <article
            key={quest.id}
            className={`screen-quest ${quest.status}${quest.main ? ' main' : ''}`}
          >
            <h2>
              {quest.main ? '⚜ ' : '✦ '}
              {quest.title}
              {quest.status === 'completed' ? ' ✓' : quest.status === 'failed' ? ' ✗' : ''}
            </h2>
            {quest.giver ? (
              <p className="screen-quest-giver">
                {quest.giver.portrait} {quest.giver.name}
              </p>
            ) : null}
            <ul>
              {quest.objectives.map((objective) => (
                <li key={objective.id} className={objective.done ? 'done' : ''}>
                  {objective.done ? '☑' : '☐'} {objective.text}
                  {objective.optional ? <em> (optional)</em> : null}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
