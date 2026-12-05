import type { ReactNode } from 'react';
import { Empty } from '../../components/ui';

interface Entry {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
  color?: string;
}

/** Zweispaltiges Layout: Liste links, Formular rechts. */
export function ListDetail({
  entries,
  selectedId,
  onSelect,
  onAdd,
  addLabel,
  emptyText,
  children,
  toolbar,
}: {
  entries: Entry[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onAdd: () => void;
  addLabel: string;
  emptyText: string;
  children: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <div className="list-detail">
      <aside className="list-pane">
        <button type="button" className="add-button" onClick={onAdd}>
          + {addLabel}
        </button>
        {toolbar}
        <ul className="entity-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                className={entry.id === selectedId ? 'entity active' : 'entity'}
                onClick={() => onSelect(entry.id)}
                style={entry.color ? { borderLeftColor: entry.color } : undefined}
              >
                <span className="entity-icon">{entry.icon}</span>
                <span className="entity-text">
                  <strong>{entry.title}</strong>
                  {entry.subtitle ? <small>{entry.subtitle}</small> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {entries.length === 0 ? <Empty>{emptyText}</Empty> : null}
      </aside>
      <section className="detail-pane">{children}</section>
    </div>
  );
}

export function DetailActions({
  onDuplicate,
  onDelete,
}: {
  onDuplicate?: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="detail-actions">
      {onDuplicate ? (
        <button type="button" className="ghost" onClick={onDuplicate}>
          Duplizieren
        </button>
      ) : null}
      <button
        type="button"
        className="ghost danger"
        onClick={() => {
          if (window.confirm('Wirklich löschen?')) onDelete();
        }}
      >
        Löschen
      </button>
    </div>
  );
}

export function useSelection<T extends { id: string }>(
  list: T[],
  selectedId: string | undefined,
): T | undefined {
  return list.find((entry) => entry.id === selectedId) ?? list[0];
}
