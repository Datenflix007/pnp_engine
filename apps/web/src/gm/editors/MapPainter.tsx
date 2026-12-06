import { createId, type GameMap, type MapDrawing, type MapShape } from '@pnp-engine/shared';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { embeddedFontCss } from '../../lib/mapdraw/fonts';
import { MAP_PRESETS } from '../../lib/mapdraw/presets';
import {
  BACKGROUNDS,
  FRAMES,
  MAP_FONTS,
  PATH_BY_ID,
  PATH_STYLES,
  TERRAINS,
  TERRAIN_BY_ID,
  hitTest,
  renderDrawing,
  renderStamp,
  renderText,
  shapeBox,
  simplify,
  smoothPath,
} from '../../lib/mapdraw/render';
import {
  STAMPS,
  STAMP_BY_ID,
  STAMP_CATEGORIES,
  STAMP_STYLE,
  stampPreview,
  type StampCategory,
} from '../../lib/mapdraw/stamps';

type Tool = 'select' | 'stamp' | 'terrain' | 'path' | 'text' | 'erase' | 'hand';

const TOOLS: { id: Tool; label: string; key: string; icon: string }[] = [
  {
    id: 'select',
    label: 'Auswählen und verschieben',
    key: 'V',
    icon: 'M5 3l12 9l-5 1l3 6l-3 1l-3 -6l-4 4z',
  },
  {
    id: 'stamp',
    label: 'Stempel setzen',
    key: 'S',
    icon: 'M8 3h8v5l-2 2v3h5v4H5v-4h5v-3L8 8zM4 20h16',
  },
  {
    id: 'terrain',
    label: 'Gelände malen',
    key: 'B',
    icon: 'M4 20c3 0 4-2 4-4s2-3 4-1c2-6 6-9 8-11c-2 4-5 8-11 11c2 2 1 4-1 4c-1 1-2 1-4 1z',
  },
  {
    id: 'path',
    label: 'Wege, Flüsse, Mauern',
    key: 'P',
    icon: 'M3 19c4-1 3-6 7-7s5 3 8-1s1-6 3-8',
  },
  { id: 'text', label: 'Beschriftung', key: 'T', icon: 'M5 5h14M12 5v14M9 19h6' },
  {
    id: 'erase',
    label: 'Radierer (Objekte löschen)',
    key: 'E',
    icon: 'M15 4l5 5l-9 9H6l-3-3zM9 10l5 5M6 18h14',
  },
  {
    id: 'hand',
    label: 'Ansicht verschieben',
    key: 'H',
    icon: 'M8 12V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6-6 6c-3 0-4-1-6-4l-2-3a1.5 1.5 0 0 1 2.5-1.5L8 13',
  },
];

const FORMATS = [
  { label: 'Quer 3:2', w: 1500, h: 1000 },
  { label: 'Breit 16:9', w: 1600, h: 900 },
  { label: 'Quer 4:3', w: 1400, h: 1050 },
  { label: 'Quadrat', w: 1200, h: 1200 },
  { label: 'Hoch 2:3', w: 1000, h: 1500 },
];

function svgUrl(markup: string): string {
  // Große Karten in Blöcken kodieren (String.fromCharCode verträgt keine Riesenarrays).
  const bytes = new TextEncoder().encode(markup);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

interface History {
  past: MapDrawing[];
  present: MapDrawing;
  future: MapDrawing[];
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MapPainter({
  map,
  onSave,
  onClose,
}: {
  map: GameMap;
  onSave: (drawing: MapDrawing, imageUrl: string) => void;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<History | undefined>(
    map.drawing ? { past: [], present: map.drawing, future: [] } : undefined,
  );
  const [saving, setSaving] = useState(false);
  const dirty = useRef(false);

  if (!history)
    return (
      <PresetPicker
        onPick={(drawing) => setHistory({ past: [], present: drawing, future: [] })}
        onClose={onClose}
      />
    );

  const save = async (close: boolean) => {
    setSaving(true);
    try {
      const fontCss = await embeddedFontCss(history.present);
      const markup = renderDrawing(history.present, { prefix: 'k', fontCss });
      onSave(history.present, svgUrl(markup));
      dirty.current = false;
      if (close) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <PainterWorkspace
      map={map}
      history={history}
      setHistory={(next) => {
        dirty.current = true;
        setHistory(next);
      }}
      saving={saving}
      onSave={() => void save(false)}
      onClose={() => {
        if (dirty.current) {
          if (window.confirm('Änderungen an der Zeichnung übernehmen?')) void save(true);
          else onClose();
        } else onClose();
      }}
      onReset={() => {
        if (window.confirm('Zeichnung verwerfen und eine neue Vorlage wählen?'))
          setHistory(undefined);
      }}
    />
  );
}

function PresetPicker({
  onPick,
  onClose,
}: {
  onPick: (drawing: MapDrawing) => void;
  onClose: () => void;
}) {
  const previews = useMemo(
    () =>
      MAP_PRESETS.map((preset) => ({ preset, drawing: preset.build() })).map(
        ({ preset, drawing }) => ({
          preset,
          drawing,
          url: svgUrl(renderDrawing(drawing, { prefix: `p${preset.id}` })),
        }),
      ),
    [],
  );
  return (
    <div className="painter painter-start" role="dialog" aria-label="Kartenvorlage wählen">
      <header className="painter-bar">
        <button type="button" className="ghost" onClick={onClose}>
          ← Zurück
        </button>
        <strong>Womit möchtest du anfangen?</strong>
        <span />
      </header>
      <div className="preset-grid">
        {previews.map(({ preset, drawing, url }) => (
          <button type="button" key={preset.id} className="preset" onClick={() => onPick(drawing)}>
            <img src={url} alt="" />
            <span className="preset-name">{preset.name}</span>
            <span className="preset-text">{preset.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

interface WorkspaceProps {
  map: GameMap;
  history: History;
  setHistory: (history: History) => void;
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
  onReset: () => void;
}

function PainterWorkspace({
  map,
  history,
  setHistory,
  saving,
  onSave,
  onClose,
  onReset,
}: WorkspaceProps) {
  const drawing = history.present;
  const [tool, setTool] = useState<Tool>('stamp');
  const [category, setCategory] = useState<StampCategory>('natur');
  const [stampIds, setStampIds] = useState<string[]>(['baum-rund']);
  const [stampScale, setStampScale] = useState(1);
  const [scatter, setScatter] = useState(false);
  const [scatterGap, setScatterGap] = useState(45);
  const [terrain, setTerrain] = useState('land');
  const [terrainMode, setTerrainMode] = useState<'pinsel' | 'flaeche'>('pinsel');
  const [brush, setBrush] = useState(80);
  const [pathStyle, setPathStyle] = useState('weg');
  const [pathWidth, setPathWidth] = useState(6);
  const [textDraft, setTextDraft] = useState({
    text: 'Neuer Ort',
    font: 'grenze',
    size: 40,
    color: '#2b2118',
    curve: 0,
  });
  const [selectedId, setSelectedId] = useState<string>();
  const [view, setView] = useState({ x: 0, y: 0, zoom: 0 });
  const [hover, setHover] = useState<{ x: number; y: number }>();
  const [live, setLive] = useState<number[]>();
  const [drag, setDrag] = useState<{
    id: string;
    dx: number;
    dy: number;
    moved: boolean;
    start: MapShape;
  }>();
  const [showLocations, setShowLocations] = useState(true);
  const [search, setSearch] = useState('');
  const stage = useRef<HTMLDivElement>(null);
  const overlay = useRef<SVGSVGElement>(null);
  const pan = useRef<{ x: number; y: number; vx: number; vy: number } | undefined>(undefined);
  const spaceDown = useRef(false);
  const scatterBatch = useRef<{ shapes: MapShape[]; last?: { x: number; y: number } } | undefined>(
    undefined,
  );
  const erasing = useRef<Set<string> | undefined>(undefined);

  const selected = drawing.shapes.find((shape) => shape.id === selectedId);

  const commit = useCallback(
    (next: MapDrawing) =>
      setHistory({
        past: [...history.past.slice(-99), history.present],
        present: next,
        future: [],
      }),
    [history, setHistory],
  );
  const updateShapes = (recipe: (shapes: MapShape[]) => MapShape[]) =>
    commit({ ...drawing, shapes: recipe(drawing.shapes) });
  const patchSelected = (patch: Partial<MapShape>) =>
    selected &&
    updateShapes((shapes) =>
      shapes.map((shape) =>
        shape.id === selected.id ? ({ ...shape, ...patch } as MapShape) : shape,
      ),
    );
  const undo = () => {
    const previous = history.past[history.past.length - 1];
    if (previous)
      setHistory({
        past: history.past.slice(0, -1),
        present: previous,
        future: [history.present, ...history.future],
      });
  };
  const redo = () => {
    const [next, ...rest] = history.future;
    if (next) setHistory({ past: [...history.past, history.present], present: next, future: rest });
  };

  // Einpassen in den sichtbaren Bereich.
  const fit = useCallback(() => {
    const element = stage.current;
    if (!element) return;
    const zoom = Math.min(
      (element.clientWidth - 40) / drawing.width,
      (element.clientHeight - 40) / drawing.height,
    );
    setView({
      zoom,
      x: (element.clientWidth - drawing.width * zoom) / 2,
      y: (element.clientHeight - drawing.height * zoom) / 2,
    });
  }, [drawing.width, drawing.height]);
  useEffect(() => {
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [fit]);

  const hideSet = useMemo(() => (drag ? new Set([drag.id]) : undefined), [drag]);
  const markup = useMemo(
    () => renderDrawing(drawing, { prefix: 'ed', ...(hideSet ? { hide: hideSet } : {}) }),
    [drawing, hideSet],
  );

  const toCanvas = (event: { clientX: number; clientY: number }) => {
    const rect = overlay.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * drawing.width,
      y: ((event.clientY - rect.top) / rect.height) * drawing.height,
    };
  };

  const placeStamp = (x: number, y: number, jitter: boolean): MapShape => {
    const id = stampIds[Math.floor(Math.random() * stampIds.length)] ?? 'baum-rund';
    return {
      id: createId('shape'),
      kind: 'stamp',
      stamp: id,
      x: Math.round(x + (jitter ? (Math.random() - 0.5) * scatterGap * 0.5 : 0)),
      y: Math.round(y + (jitter ? (Math.random() - 0.5) * scatterGap * 0.5 : 0)),
      scale: Math.round(stampScale * (jitter ? 0.8 + Math.random() * 0.4 : 1) * 100) / 100,
      rotation: 0,
      flip: jitter ? Math.random() > 0.5 : false,
    };
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    overlay.current?.setPointerCapture(event.pointerId);
    const point = toCanvas(event);
    if (event.button === 1 || tool === 'hand' || spaceDown.current) {
      pan.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
      return;
    }
    if (event.button !== 0) return;
    if (tool === 'select') {
      const hit = hitTest(drawing, point.x, point.y);
      setSelectedId(hit?.id);
      if (hit && (hit.kind === 'stamp' || hit.kind === 'text'))
        setDrag({ id: hit.id, dx: hit.x - point.x, dy: hit.y - point.y, moved: false, start: hit });
      else if (hit) setDrag({ id: hit.id, dx: point.x, dy: point.y, moved: false, start: hit });
    } else if (tool === 'stamp') {
      if (scatter) {
        const first = placeStamp(point.x, point.y, true);
        scatterBatch.current = { shapes: [first], last: point };
        setLive([]);
      } else {
        const shape = placeStamp(point.x, point.y, false);
        updateShapes((shapes) => [...shapes, shape]);
      }
    } else if (tool === 'terrain' || tool === 'path') {
      setLive([Math.round(point.x), Math.round(point.y)]);
    } else if (tool === 'text') {
      const shape: MapShape = {
        id: createId('shape'),
        kind: 'text',
        x: Math.round(point.x),
        y: Math.round(point.y),
        rotation: 0,
        ...textDraft,
      };
      updateShapes((shapes) => [...shapes, shape]);
      setSelectedId(shape.id);
      setTool('select');
    } else if (tool === 'erase') {
      erasing.current = new Set();
      const hit = hitTest(drawing, point.x, point.y);
      if (hit) erasing.current.add(hit.id);
      setLive([]);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = toCanvas(event);
    setHover(point);
    if (pan.current) {
      setView((current) => ({
        ...current,
        x: pan.current!.vx + event.clientX - pan.current!.x,
        y: pan.current!.vy + event.clientY - pan.current!.y,
      }));
      return;
    }
    if (drag) {
      setDrag({ ...drag, moved: true });
      return;
    }
    if (scatterBatch.current?.last) {
      const last = scatterBatch.current.last;
      if (Math.hypot(point.x - last.x, point.y - last.y) >= scatterGap) {
        scatterBatch.current.shapes.push(placeStamp(point.x, point.y, true));
        scatterBatch.current.last = point;
        setLive([]);
      }
      return;
    }
    if (erasing.current) {
      const hit = hitTest(drawing, point.x, point.y);
      if (hit && !erasing.current.has(hit.id)) {
        erasing.current.add(hit.id);
        setLive([]);
      }
      return;
    }
    if (live && (tool === 'terrain' || tool === 'path'))
      setLive([...live, Math.round(point.x), Math.round(point.y)]);
  };

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (pan.current) {
      pan.current = undefined;
      return;
    }
    const point = toCanvas(event);
    if (drag) {
      if (drag.moved) {
        const start = drag.start;
        let moved: MapShape;
        if (start.kind === 'stamp' || start.kind === 'text')
          moved = { ...start, x: Math.round(point.x + drag.dx), y: Math.round(point.y + drag.dy) };
        else {
          const dx = point.x - drag.dx;
          const dy = point.y - drag.dy;
          moved = {
            ...start,
            points: start.points.map((value, index) => Math.round(value + (index % 2 ? dy : dx))),
          };
        }
        updateShapes((shapes) => shapes.map((shape) => (shape.id === drag.id ? moved : shape)));
      }
      setDrag(undefined);
      return;
    }
    if (scatterBatch.current) {
      const batch = scatterBatch.current.shapes;
      scatterBatch.current = undefined;
      setLive(undefined);
      updateShapes((shapes) => [...shapes, ...batch]);
      return;
    }
    if (erasing.current) {
      const ids = erasing.current;
      erasing.current = undefined;
      setLive(undefined);
      if (ids.size) updateShapes((shapes) => shapes.filter((shape) => !ids.has(shape.id)));
      return;
    }
    if (live && live.length >= 2) {
      const points = simplify(live, tool === 'terrain' ? Math.max(4, brush / 6) : 5);
      if (tool === 'terrain') {
        const closed = terrainMode === 'flaeche' && points.length >= 6;
        updateShapes((shapes) => [
          ...shapes,
          { id: createId('shape'), kind: 'terrain', terrain, width: brush, closed, points },
        ]);
      } else if (points.length >= 4) {
        updateShapes((shapes) => [
          ...shapes,
          { id: createId('shape'), kind: 'path', style: pathStyle, width: pathWidth, points },
        ]);
      }
    }
    setLive(undefined);
  };

  const onWheel = (event: React.WheelEvent) => {
    const rect = stage.current!.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    const factor = Math.exp(-event.deltaY * 0.0015);
    setView((current) => {
      const zoom = Math.min(8, Math.max(0.1, current.zoom * factor));
      const k = zoom / current.zoom;
      return { zoom, x: mx - (mx - current.x) * k, y: my - (my - current.y) * k };
    });
  };
  const zoomBy = (factor: number) => {
    const element = stage.current!;
    onWheel({
      clientX: element.getBoundingClientRect().left + element.clientWidth / 2,
      clientY: element.getBoundingClientRect().top + element.clientHeight / 2,
      deltaY: -Math.log(factor) / 0.0015,
    } as React.WheelEvent);
  };

  // Tastatur
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      )
        return;
      const mod = event.ctrlKey || event.metaKey;
      if (event.key === ' ') {
        spaceDown.current = true;
        event.preventDefault();
        return;
      }
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'd' && selected) {
        event.preventDefault();
        duplicate();
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selected) {
        updateShapes((shapes) => shapes.filter((shape) => shape.id !== selected.id));
        setSelectedId(undefined);
        return;
      }
      if (event.key === 'Escape') {
        setSelectedId(undefined);
        setLive(undefined);
        return;
      }
      if (
        selected &&
        (selected.kind === 'stamp' || selected.kind === 'text') &&
        event.key.startsWith('Arrow')
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        patchSelected({ x: selected.x + dx, y: selected.y + dy });
        return;
      }
      if (selected?.kind === 'stamp' && (event.key === '+' || event.key === '-')) {
        patchSelected({
          scale: Math.max(
            0.1,
            Math.round(selected.scale * (event.key === '+' ? 1.1 : 0.9) * 100) / 100,
          ),
        });
        return;
      }
      if (
        selected &&
        (selected.kind === 'stamp' || selected.kind === 'text') &&
        event.key.toLowerCase() === 'r'
      ) {
        patchSelected({
          rotation: ((selected.rotation + (event.shiftKey ? -15 : 15) + 540) % 360) - 180,
        });
        return;
      }
      if (mod) return;
      const match = TOOLS.find((entry) => entry.key.toLowerCase() === event.key.toLowerCase());
      if (match) setTool(match.id);
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === ' ') spaceDown.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  const duplicate = () => {
    if (!selected) return;
    const copy: MapShape =
      selected.kind === 'stamp' || selected.kind === 'text'
        ? { ...selected, id: createId('shape'), x: selected.x + 30, y: selected.y + 30 }
        : {
            ...selected,
            id: createId('shape'),
            points: selected.points.map((value) => value + 30),
          };
    updateShapes((shapes) => [...shapes, copy]);
    setSelectedId(copy.id);
  };
  const reorder = (toFront: boolean) =>
    selected &&
    updateShapes((shapes) => {
      const rest = shapes.filter((shape) => shape.id !== selected.id);
      return toFront ? [...rest, selected] : [selected, ...rest];
    });

  // ---------- Overlay (Vorschau, Auswahl) ----------
  const overlayContent = () => {
    const parts: string[] = [];
    if (drag && hover) {
      const start = drag.start;
      if (start.kind === 'stamp')
        parts.push(renderStamp({ ...start, x: hover.x + drag.dx, y: hover.y + drag.dy }));
      else if (start.kind === 'text')
        parts.push(
          renderText({ ...start, x: hover.x + drag.dx, y: hover.y + drag.dy }, 'drag-tp', false),
        );
      else {
        const dx = hover.x - drag.dx;
        const dy = hover.y - drag.dy;
        const pts = start.points.map((value, index) => value + (index % 2 ? dy : dx));
        parts.push(
          `<path d="${smoothPath(pts, start.kind === 'terrain' && start.closed)}" fill="${start.kind === 'terrain' && start.closed ? 'rgba(43,33,24,.25)' : 'none'}" stroke="rgba(43,33,24,.5)" stroke-width="${start.width}" stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      }
    }
    if (scatterBatch.current)
      parts.push(
        ...scatterBatch.current.shapes.map((shape) =>
          shape.kind === 'stamp' ? renderStamp(shape) : '',
        ),
      );
    if (live && live.length >= 2 && (tool === 'terrain' || tool === 'path')) {
      if (tool === 'terrain') {
        const color =
          TERRAIN_BY_ID[terrain]?.color ?? (terrain === 'radierer' ? '#ffffff' : '#e2cf9f');
        parts.push(
          terrainMode === 'flaeche'
            ? `<path d="${smoothPath(live, true)}" fill="${color}" fill-opacity=".7" stroke="#2b2118" stroke-width="2" stroke-dasharray="8 6"/>`
            : `<path d="${smoothPath(live)}" fill="none" stroke="${color}" stroke-opacity=".75" stroke-width="${brush}" stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      } else
        parts.push((PATH_BY_ID[pathStyle] ?? PATH_STYLES[0]!).render(smoothPath(live), pathWidth));
    }
    if (erasing.current)
      for (const id of erasing.current) {
        const shape = drawing.shapes.find((candidate) => candidate.id === id);
        if (shape) {
          const box = shapeBox(shape);
          parts.push(
            `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="rgba(181,50,31,.25)" stroke="#b5321f" stroke-width="2"/>`,
          );
        }
      }
    if (hover && !drag && !live && !pan.current) {
      if (tool === 'stamp') {
        const def = STAMP_BY_ID[stampIds[0] ?? ''];
        if (def)
          parts.push(
            `<g opacity=".55">${renderStamp({ id: 'ghost', kind: 'stamp', stamp: def.id, x: hover.x, y: hover.y, scale: stampScale, rotation: 0, flip: false })}</g>`,
          );
      }
      if (tool === 'terrain' && terrainMode === 'pinsel')
        parts.push(
          `<circle cx="${hover.x}" cy="${hover.y}" r="${brush / 2}" fill="none" stroke="#2b2118" stroke-width="1.5" stroke-dasharray="5 4"/>`,
        );
      if (tool === 'erase' || tool === 'select') {
        const hit = hitTest(drawing, hover.x, hover.y);
        if (hit && hit.id !== selectedId) {
          const box = shapeBox(hit);
          parts.push(
            `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="none" stroke="${tool === 'erase' ? '#b5321f' : '#33508f'}" stroke-width="1.5" stroke-dasharray="6 4"/>`,
          );
        }
      }
    }
    if (selected && !drag) {
      const box = shapeBox(selected);
      parts.push(
        `<rect x="${box.x - 4}" y="${box.y - 4}" width="${box.w + 8}" height="${box.h + 8}" fill="none" stroke="#33508f" stroke-width="2.5" stroke-dasharray="8 5"/>`,
      );
    }
    return parts.join('');
  };

  const locationPins = showLocations
    ? map.locations.map((location) => {
        const x = (location.x / 100) * drawing.width;
        const y = (location.y / 100) * drawing.height;
        return `<g opacity=".8"><circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="#b5321f" stroke-width="3"/><text x="${x}" y="${y - 16}" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#b5321f" stroke="#fff" stroke-width="3" paint-order="stroke">${location.name.replace(/[<&>]/g, '')}</text></g>`;
      })
    : [];

  const stampsShown = STAMPS.filter((stamp) =>
    search
      ? `${stamp.name} ${stamp.id}`.toLowerCase().includes(search.toLowerCase())
      : stamp.category === category,
  );
  const stampPreviews = useMemo(
    () => Object.fromEntries(STAMPS.map((stamp) => [stamp.id, svgUrl(stampPreview(stamp))])),
    [],
  );
  const terrainPreviews = useMemo(
    () =>
      Object.fromEntries(
        TERRAINS.map((def) => [
          def.id,
          svgUrl(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 50"><defs>${def.pattern('p')}</defs><rect width="80" height="50" fill="url(#p)" stroke="#2b2118" stroke-width="4"/></svg>`,
          ),
        ]),
      ),
    [],
  );

  const cursor =
    pan.current || tool === 'hand'
      ? 'grab'
      : tool === 'select'
        ? 'default'
        : tool === 'erase'
          ? 'not-allowed'
          : 'crosshair';

  return (
    <div className="painter" role="dialog" aria-label={`Kartenzeichner: ${map.name}`}>
      <header className="painter-bar">
        <button type="button" className="ghost" onClick={onClose}>
          ← Zurück
        </button>
        <strong className="painter-title">{map.name}</strong>
        <div className="painter-actions">
          <button
            type="button"
            className="icon-button"
            title="Rückgängig (Strg+Z)"
            disabled={!history.past.length}
            onClick={undo}
          >
            ↶
          </button>
          <button
            type="button"
            className="icon-button"
            title="Wiederholen (Strg+Y)"
            disabled={!history.future.length}
            onClick={redo}
          >
            ↷
          </button>
          <span className="painter-sep" />
          <button
            type="button"
            className="icon-button"
            title="Verkleinern"
            onClick={() => zoomBy(1 / 1.25)}
          >
            −
          </button>
          <button type="button" className="ghost small" title="Einpassen" onClick={fit}>
            {Math.round(view.zoom * 100)} %
          </button>
          <button
            type="button"
            className="icon-button"
            title="Vergrößern"
            onClick={() => zoomBy(1.25)}
          >
            +
          </button>
          <span className="painter-sep" />
          <label className="checkbox small">
            <input
              type="checkbox"
              checked={showLocations}
              onChange={(event) => setShowLocations(event.target.checked)}
            />
            Orte einblenden
          </label>
          <button type="button" className="ghost small" onClick={onReset}>
            Neue Vorlage
          </button>
          <button type="button" className="primary" disabled={saving} onClick={onSave}>
            {saving ? 'Speichere …' : 'Als Kartenbild übernehmen'}
          </button>
        </div>
      </header>

      <div className="painter-body">
        <nav className="painter-tools" aria-label="Werkzeuge">
          {TOOLS.map((entry) => (
            <button
              type="button"
              key={entry.id}
              className={tool === entry.id ? 'tool active' : 'tool'}
              title={`${entry.label} (${entry.key})`}
              aria-label={entry.label}
              aria-pressed={tool === entry.id}
              onClick={() => setTool(entry.id)}
            >
              <Icon d={entry.icon} />
            </button>
          ))}
        </nav>

        <div className="painter-stage" ref={stage} onWheel={onWheel}>
          <div
            className="painter-canvas"
            style={{
              width: drawing.width,
              height: drawing.height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            <div className="painter-art" dangerouslySetInnerHTML={{ __html: markup }} />
            <svg
              ref={overlay}
              className="painter-overlay"
              viewBox={`0 0 ${drawing.width} ${drawing.height}`}
              style={{ cursor }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={() => setHover(undefined)}
              dangerouslySetInnerHTML={{
                __html: `<style>${STAMP_STYLE}</style>${locationPins.join('')}${overlayContent()}`,
              }}
            />
          </div>
        </div>

        <aside className="painter-panel">
          {tool === 'stamp' ? (
            <>
              <h3>Stempel</h3>
              <input
                className="painter-search"
                type="search"
                placeholder="Suchen: Burg, Baum, Drache …"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {!search ? (
                <div className="painter-seg">
                  {STAMP_CATEGORIES.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      className={category === entry.id ? 'active' : ''}
                      onClick={() => setCategory(entry.id)}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="stamp-grid">
                {stampsShown.map((stamp) => (
                  <button
                    type="button"
                    key={stamp.id}
                    title={`${stamp.name} – Strg+Klick: mehrere zum Streuen`}
                    className={stampIds.includes(stamp.id) ? 'stamp active' : 'stamp'}
                    onClick={(event) => {
                      if (event.ctrlKey || event.metaKey || event.shiftKey)
                        setStampIds((current) =>
                          current.includes(stamp.id)
                            ? current.filter((id) => id !== stamp.id)
                            : [...current, stamp.id],
                        );
                      else setStampIds([stamp.id]);
                    }}
                  >
                    <img src={stampPreviews[stamp.id]} alt="" />
                    <span>{stamp.name}</span>
                  </button>
                ))}
              </div>
              <label className="slider">
                Größe{' '}
                <input
                  type="range"
                  min="0.3"
                  max="4"
                  step="0.05"
                  value={stampScale}
                  onChange={(event) => setStampScale(Number(event.target.value))}
                />
                <output>{Math.round(stampScale * 100)} %</output>
              </label>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={scatter}
                  onChange={(event) => setScatter(event.target.checked)}
                />
                Streuen: beim Ziehen viele setzen (zufällige Größe und Richtung)
              </label>
              {scatter ? (
                <label className="slider">
                  Abstand{' '}
                  <input
                    type="range"
                    min="15"
                    max="160"
                    value={scatterGap}
                    onChange={(event) => setScatterGap(Number(event.target.value))}
                  />
                  <output>{scatterGap}</output>
                </label>
              ) : null}
              <p className="muted small">
                Mit Strg+Klick mehrere Stempel wählen – beim Streuen wird zufällig gemischt, z. B.
                für Wälder.
              </p>
            </>
          ) : null}

          {tool === 'terrain' ? (
            <>
              <h3>Gelände</h3>
              <div className="painter-seg">
                <button
                  type="button"
                  className={terrainMode === 'pinsel' ? 'active' : ''}
                  onClick={() => setTerrainMode('pinsel')}
                >
                  Pinsel
                </button>
                <button
                  type="button"
                  className={terrainMode === 'flaeche' ? 'active' : ''}
                  onClick={() => setTerrainMode('flaeche')}
                >
                  Fläche umranden
                </button>
              </div>
              <div className="terrain-grid">
                {TERRAINS.map((def) => (
                  <button
                    type="button"
                    key={def.id}
                    className={terrain === def.id ? 'terrain active' : 'terrain'}
                    onClick={() => setTerrain(def.id)}
                  >
                    <img src={terrainPreviews[def.id]} alt="" />
                    <span>{def.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={terrain === 'radierer' ? 'terrain active' : 'terrain'}
                  onClick={() => setTerrain('radierer')}
                >
                  <span className="terrain-eraser">⌫</span>
                  <span>Gelände radieren</span>
                </button>
              </div>
              {terrainMode === 'pinsel' ? (
                <label className="slider">
                  Pinsel{' '}
                  <input
                    type="range"
                    min="10"
                    max="320"
                    value={brush}
                    onChange={(event) => setBrush(Number(event.target.value))}
                  />
                  <output>{brush}</output>
                </label>
              ) : null}
              <p className="muted small">
                Gleiche Gelände verschmelzen und bekommen eine gemeinsame Tintenkante. Auf
                Meer-Hintergründen entstehen Küstenlinien.
              </p>
            </>
          ) : null}

          {tool === 'path' ? (
            <>
              <h3>Wege und Linien</h3>
              <div className="path-list">
                {PATH_STYLES.map((style) => (
                  <button
                    type="button"
                    key={style.id}
                    className={pathStyle === style.id ? 'path-style active' : 'path-style'}
                    onClick={() => {
                      setPathStyle(style.id);
                      setPathWidth(style.width);
                    }}
                  >
                    <svg
                      viewBox="0 0 120 24"
                      width="120"
                      height="24"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{
                        __html: style.render('M6 16C30 4 60 22 114 8', Math.min(style.width, 10)),
                      }}
                    />
                    <span>{style.name}</span>
                  </button>
                ))}
              </div>
              <label className="slider">
                Breite{' '}
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={pathWidth}
                  onChange={(event) => setPathWidth(Number(event.target.value))}
                />
                <output>{pathWidth}</output>
              </label>
            </>
          ) : null}

          {tool === 'text' ? (
            <>
              <h3>Beschriftung</h3>
              <TextControls
                value={textDraft}
                onChange={(patch) => setTextDraft({ ...textDraft, ...patch })}
              />
              <p className="muted small">Klick auf die Karte setzt die Beschriftung.</p>
            </>
          ) : null}

          {tool === 'erase' ? (
            <>
              <h3>Radierer</h3>
              <p className="muted">
                Klicken oder darüberziehen löscht Stempel, Wege, Beschriftungen und Geländestriche.
                Zum Ausradieren von Gelände-Farbe nimm im Gelände-Werkzeug „Gelände radieren“.
              </p>
            </>
          ) : null}

          {tool === 'hand' ? (
            <p className="muted">
              Ziehen verschiebt die Ansicht. Mausrad zoomt, Leertaste halten schaltet jederzeit auf
              die Hand.
            </p>
          ) : null}

          {tool === 'select' && selected ? (
            <SelectionPanel
              shape={selected}
              onPatch={patchSelected}
              onDuplicate={duplicate}
              onDelete={() => {
                updateShapes((shapes) => shapes.filter((shape) => shape.id !== selected.id));
                setSelectedId(undefined);
              }}
              onFront={() => reorder(true)}
              onBack={() => reorder(false)}
            />
          ) : null}

          {tool === 'select' && !selected ? (
            <>
              <h3>Karte</h3>
              <label className="field-inline">
                Hintergrund
                <select
                  value={drawing.background}
                  onChange={(event) => commit({ ...drawing, background: event.target.value })}
                >
                  {BACKGROUNDS.map((bg) => (
                    <option key={bg.id} value={bg.id}>
                      {bg.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-inline">
                Rahmen
                <select
                  value={drawing.frame}
                  onChange={(event) => commit({ ...drawing, frame: event.target.value })}
                >
                  {FRAMES.map((frame) => (
                    <option key={frame.id} value={frame.id}>
                      {frame.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-inline">
                Format
                <select
                  value={`${drawing.width}x${drawing.height}`}
                  onChange={(event) => {
                    const [w, h] = event.target.value.split('x').map(Number);
                    commit({ ...drawing, width: w!, height: h! });
                  }}
                >
                  {FORMATS.map((format) => (
                    <option key={format.label} value={`${format.w}x${format.h}`}>
                      {format.label} ({format.w}×{format.h})
                    </option>
                  ))}
                  {!FORMATS.some(
                    (format) => format.w === drawing.width && format.h === drawing.height,
                  ) ? (
                    <option value={`${drawing.width}x${drawing.height}`}>
                      Eigenes ({drawing.width}×{drawing.height})
                    </option>
                  ) : null}
                </select>
              </label>
              <label className="field-inline">
                Raster
                <select
                  value={drawing.grid.kind}
                  onChange={(event) =>
                    commit({
                      ...drawing,
                      grid: {
                        ...drawing.grid,
                        kind: event.target.value as MapDrawing['grid']['kind'],
                      },
                    })
                  }
                >
                  <option value="none">ohne</option>
                  <option value="square">Quadrate</option>
                  <option value="hex">Sechsecke</option>
                </select>
              </label>
              {drawing.grid.kind !== 'none' ? (
                <>
                  <label className="slider">
                    Feldgröße{' '}
                    <input
                      type="range"
                      min="20"
                      max="200"
                      value={drawing.grid.size}
                      onChange={(event) =>
                        commit({
                          ...drawing,
                          grid: { ...drawing.grid, size: Number(event.target.value) },
                        })
                      }
                    />
                    <output>{drawing.grid.size}</output>
                  </label>
                  <label className="slider">
                    Deckkraft{' '}
                    <input
                      type="range"
                      min="0.05"
                      max="1"
                      step="0.05"
                      value={drawing.grid.opacity}
                      onChange={(event) =>
                        commit({
                          ...drawing,
                          grid: { ...drawing.grid, opacity: Number(event.target.value) },
                        })
                      }
                    />
                    <output>{Math.round(drawing.grid.opacity * 100)} %</output>
                  </label>
                </>
              ) : null}
              <p className="muted small">
                {drawing.shapes.length} Elemente. Klick auf ein Element wählt es aus; ziehen
                verschiebt.
              </p>
              <details className="shortcuts">
                <summary>Tastenkürzel</summary>
                <ul>
                  <li>V S B P T E H – Werkzeuge</li>
                  <li>Strg+Z / Strg+Y – rückgängig / wiederholen</li>
                  <li>Entf – löschen · Strg+D – duplizieren</li>
                  <li>Pfeile – verschieben · + / − – Größe · R – drehen</li>
                  <li>Leertaste halten – Ansicht verschieben · Mausrad – zoomen</li>
                </ul>
              </details>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

type TextValues = { text: string; font: string; size: number; color: string; curve: number };

function TextControls({
  value,
  onChange,
}: {
  value: TextValues;
  onChange: (patch: Partial<TextValues>) => void;
}) {
  return (
    <>
      <input
        className="painter-search"
        value={value.text}
        onChange={(event) => onChange({ text: event.target.value })}
        aria-label="Text"
      />
      <div className="font-grid">
        {MAP_FONTS.map((font) => (
          <button
            type="button"
            key={font.id}
            className={value.font === font.id ? 'active' : ''}
            style={{ fontFamily: `'${font.family}', serif` }}
            onClick={() => onChange({ font: font.id })}
          >
            {font.name}
          </button>
        ))}
      </div>
      <label className="slider">
        Größe{' '}
        <input
          type="range"
          min="10"
          max="160"
          value={value.size}
          onChange={(event) => onChange({ size: Number(event.target.value) })}
        />
        <output>{value.size}</output>
      </label>
      <label className="slider">
        Bogen{' '}
        <input
          type="range"
          min="-100"
          max="100"
          value={value.curve}
          onChange={(event) => onChange({ curve: Number(event.target.value) })}
        />
        <output>{value.curve}</output>
      </label>
      <div className="swatches-row">
        {[
          '#2b2118',
          '#b5321f',
          '#33508f',
          '#5e7a45',
          '#7a4b2a',
          '#d4a93a',
          '#f3ead2',
          '#2c3f4a',
        ].map((color) => (
          <button
            type="button"
            key={color}
            aria-label={`Farbe ${color}`}
            className={value.color === color ? 'swatch active' : 'swatch'}
            style={{ background: color }}
            onClick={() => onChange({ color })}
          />
        ))}
        <input
          type="color"
          value={value.color}
          onChange={(event) => onChange({ color: event.target.value })}
          aria-label="Eigene Farbe"
        />
      </div>
    </>
  );
}

function SelectionPanel({
  shape,
  onPatch,
  onDuplicate,
  onDelete,
  onFront,
  onBack,
}: {
  shape: MapShape;
  onPatch: (patch: Partial<MapShape>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onFront: () => void;
  onBack: () => void;
}) {
  return (
    <>
      <h3>
        {shape.kind === 'stamp'
          ? (STAMP_BY_ID[shape.stamp]?.name ?? 'Stempel')
          : shape.kind === 'text'
            ? 'Beschriftung'
            : shape.kind === 'path'
              ? (PATH_BY_ID[shape.style]?.name ?? 'Linie')
              : shape.terrain === 'radierer'
                ? 'Radierstrich'
                : (TERRAIN_BY_ID[shape.terrain]?.name ?? 'Gelände')}
      </h3>
      {shape.kind === 'stamp' ? (
        <>
          <label className="slider">
            Größe{' '}
            <input
              type="range"
              min="0.1"
              max="6"
              step="0.05"
              value={shape.scale}
              onChange={(event) => onPatch({ scale: Number(event.target.value) })}
            />
            <output>{Math.round(shape.scale * 100)} %</output>
          </label>
          <label className="slider">
            Drehung{' '}
            <input
              type="range"
              min="-180"
              max="180"
              value={shape.rotation}
              onChange={(event) => onPatch({ rotation: Number(event.target.value) })}
            />
            <output>{shape.rotation}°</output>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={shape.flip}
              onChange={(event) => onPatch({ flip: event.target.checked })}
            />
            Spiegeln
          </label>
        </>
      ) : null}
      {shape.kind === 'text' ? (
        <>
          <TextControls value={shape} onChange={onPatch} />
          <label className="slider">
            Drehung{' '}
            <input
              type="range"
              min="-180"
              max="180"
              value={shape.rotation}
              onChange={(event) => onPatch({ rotation: Number(event.target.value) })}
            />
            <output>{shape.rotation}°</output>
          </label>
        </>
      ) : null}
      {shape.kind === 'path' ? (
        <>
          <label className="field-inline">
            Stil
            <select
              value={shape.style}
              onChange={(event) => onPatch({ style: event.target.value })}
            >
              {PATH_STYLES.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name}
                </option>
              ))}
            </select>
          </label>
          <label className="slider">
            Breite{' '}
            <input
              type="range"
              min="1"
              max="60"
              value={shape.width}
              onChange={(event) => onPatch({ width: Number(event.target.value) })}
            />
            <output>{shape.width}</output>
          </label>
        </>
      ) : null}
      {shape.kind === 'terrain' ? (
        <>
          <label className="field-inline">
            Gelände
            <select
              value={shape.terrain}
              onChange={(event) => onPatch({ terrain: event.target.value })}
            >
              {TERRAINS.map((def) => (
                <option key={def.id} value={def.id}>
                  {def.name}
                </option>
              ))}
              <option value="radierer">Radierer</option>
            </select>
          </label>
          {!shape.closed ? (
            <label className="slider">
              Breite{' '}
              <input
                type="range"
                min="10"
                max="320"
                value={shape.width}
                onChange={(event) => onPatch({ width: Number(event.target.value) })}
              />
              <output>{shape.width}</output>
            </label>
          ) : null}
        </>
      ) : null}
      <div className="row wrap">
        <button type="button" className="ghost small" onClick={onDuplicate}>
          Duplizieren
        </button>
        <button type="button" className="ghost small" onClick={onFront}>
          Nach vorn
        </button>
        <button type="button" className="ghost small" onClick={onBack}>
          Nach hinten
        </button>
        <button type="button" className="danger small" onClick={onDelete}>
          Löschen
        </button>
      </div>
    </>
  );
}
