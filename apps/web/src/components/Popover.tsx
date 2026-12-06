import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Ausklappmenü an einem Knopf; schließt bei Klick daneben oder Escape. */
export function Popover({
  label,
  children,
  className = '',
  align = 'start',
  title,
}: {
  label: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  align?: 'start' | 'end';
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className={`popover ${className}`} ref={root}>
      <button
        type="button"
        className={open ? 'popover-trigger open' : 'popover-trigger'}
        aria-expanded={open}
        title={title}
        onClick={() => setOpen(!open)}
      >
        {label}
      </button>
      {open ? (
        <div className={`popover-panel align-${align}`} role="dialog">
          {typeof children === 'function' ? children(close) : children}
        </div>
      ) : null}
    </div>
  );
}
