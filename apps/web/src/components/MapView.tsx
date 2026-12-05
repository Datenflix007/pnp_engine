import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export interface MapViewLocation {
  id: string;
  name: string;
  x: number;
  y: number;
  icon: string;
  color: string;
  connections: string[];
  /** Nur Spielleitung: noch nicht aufgedeckt (wird gedimmt gezeigt). */
  hidden?: boolean;
  /** Nur Spielleitung: Übergang zu anderer Karte. */
  linked?: boolean;
}

export interface MapViewToken {
  id: string;
  locationId: string;
  label: string;
  imageUrl?: string | undefined;
  color: string;
  title: string;
  kind: 'character' | 'npc';
  dim?: boolean;
}

interface MapViewProps {
  name?: string;
  imageUrl?: string | undefined;
  aspect: number;
  locations: MapViewLocation[];
  tokens?: MapViewToken[];
  selectedId?: string | undefined;
  highlightIds?: string[];
  onLocationClick?: (id: string) => void;
  onTokenClick?: (token: MapViewToken) => void;
  /** Editor: Klick auf freie Fläche (Prozentkoordinaten). */
  onBackgroundClick?: (x: number, y: number) => void;
  /** Editor: Ort verschoben. */
  onLocationMove?: (id: string, x: number, y: number) => void;
  showLabels?: boolean;
  large?: boolean;
}

export function MapView(props: MapViewProps) {
  const { aspect, locations, tokens = [], selectedId, onLocationMove, showLabels = true } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; moved: boolean }>();
  const byId = new Map(locations.map((location) => [location.id, location]));

  const toPercent = (event: { clientX: number; clientY: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    return {
      x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const onPointerDown = (event: ReactPointerEvent, id: string) => {
    if (!onLocationMove) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const position = toPercent(event);
    setDrag({ id, ...position, moved: false });
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    if (!drag) return;
    const position = toPercent(event);
    setDrag({ ...drag, ...position, moved: true });
  };
  const onPointerUp = (id: string) => {
    if (drag?.moved && onLocationMove)
      onLocationMove(drag.id, Math.round(drag.x * 10) / 10, Math.round(drag.y * 10) / 10);
    else props.onLocationClick?.(id);
    setDrag(undefined);
  };

  const positionOf = (location: MapViewLocation) =>
    drag?.id === location.id ? { x: drag.x, y: drag.y } : { x: location.x, y: location.y };

  const drawn = new Set<string>();
  const lines: {
    key: string;
    from: { x: number; y: number };
    to: { x: number; y: number };
    hidden: boolean;
  }[] = [];
  for (const location of locations) {
    for (const targetId of location.connections) {
      const target = byId.get(targetId);
      const key = [location.id, targetId].sort().join('|');
      if (!target || drawn.has(key)) continue;
      drawn.add(key);
      lines.push({
        key,
        from: positionOf(location),
        to: positionOf(target),
        hidden: Boolean(location.hidden || target.hidden),
      });
    }
  }

  const tokensAt = new Map<string, MapViewToken[]>();
  for (const token of tokens) {
    if (!byId.has(token.locationId)) continue;
    tokensAt.set(token.locationId, [...(tokensAt.get(token.locationId) ?? []), token]);
  }

  return (
    <div
      ref={containerRef}
      className={`map-view${props.large ? ' map-large' : ''}${props.onBackgroundClick ? ' map-editable' : ''}`}
      style={{ aspectRatio: String(aspect) }}
      onPointerMove={onPointerMove}
      onClick={(event) => {
        if (
          event.target === event.currentTarget ||
          (event.target as HTMLElement).classList.contains('map-bg')
        ) {
          const position = toPercent(event);
          props.onBackgroundClick?.(
            Math.round(position.x * 10) / 10,
            Math.round(position.y * 10) / 10,
          );
        }
      }}
    >
      {props.imageUrl ? (
        <img className="map-bg map-image" src={props.imageUrl} alt="" draggable={false} />
      ) : (
        <div className="map-bg map-parchment" />
      )}
      <svg
        className="map-lines"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {lines.map((line) => (
          <line
            key={line.key}
            x1={line.from.x}
            y1={line.from.y}
            x2={line.to.x}
            y2={line.to.y}
            className={line.hidden ? 'map-line hidden' : 'map-line'}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {locations.map((location) => {
        const position = positionOf(location);
        const here = tokensAt.get(location.id) ?? [];
        const highlighted = props.highlightIds?.includes(location.id);
        return (
          <div
            key={location.id}
            className={`map-location${location.hidden ? ' is-hidden' : ''}${selectedId === location.id ? ' is-selected' : ''}${highlighted ? ' is-highlighted' : ''}${props.onLocationClick || onLocationMove ? ' is-clickable' : ''}`}
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`,
              ['--loc-color' as string]: location.color,
            }}
            onPointerDown={(event) => onPointerDown(event, location.id)}
            onPointerUp={() => (onLocationMove ? onPointerUp(location.id) : undefined)}
            onClick={(event) => {
              event.stopPropagation();
              if (!onLocationMove) props.onLocationClick?.(location.id);
            }}
            title={location.name}
          >
            <span className="map-marker">{location.icon}</span>
            {showLabels ? (
              <span className="map-label">
                {location.name}
                {location.linked ? ' ↪' : ''}
              </span>
            ) : null}
            {here.length > 0 ? (
              <span className="map-tokens">
                {here.map((token) => (
                  <button
                    type="button"
                    key={token.id}
                    className={`map-token token-${token.kind}${token.dim ? ' is-dim' : ''}`}
                    style={{ borderColor: token.color }}
                    title={token.title}
                    onClick={(event) => {
                      event.stopPropagation();
                      props.onTokenClick?.(token);
                    }}
                  >
                    {token.imageUrl ? <img src={token.imageUrl} alt="" /> : token.label}
                  </button>
                ))}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
