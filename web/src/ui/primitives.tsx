import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

/* ------------------------------------------------------------------ icons */
type IconProps = { size?: number; className?: string };

const svg = (paths: ReactNode, viewBox = '0 0 24 24') =>
  function Icon({ size = 18, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        className={className}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths}
      </svg>
    );
  };

export const IconLeaf = svg(
  <>
    <path d="M12 3c5 0 9 4 9 9 0 5-4 9-9 9S3 17 3 12s4-9 9-9z" fill="currentColor" stroke="none" />
    <circle cx="12" cy="11" r="2.6" fill="var(--bg)" stroke="none" />
    <path d="M12 13.6V18" />
  </>,
);
export const IconGrid = svg(
  <>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </>,
);
export const IconSliders = svg(
  <>
    <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
    <circle cx="15" cy="6" r="2" />
    <circle cx="7" cy="12" r="2" />
    <circle cx="17" cy="18" r="2" />
  </>,
);
export const IconSprout = svg(
  <>
    <path d="M12 21v-7" />
    <path d="M12 14c0-4 3-7 7-7 0 4-3 7-7 7z" />
    <path d="M12 16c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" />
  </>,
);
export const IconLayers = svg(
  <>
    <path d="M12 3l9 5-9 5-9-5 9-5z" />
    <path d="M3 13l9 5 9-5" />
    <path d="M3 17.5l9 5 9-5" />
  </>,
);
export const IconTarget = svg(
  <>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </>,
);
export const IconBook = svg(
  <>
    <path d="M4 5.5A2.5 2.5 0 016.5 3H19v15H6.5A2.5 2.5 0 004 20.5V5.5z" />
    <path d="M19 18v3H6.5A2.5 2.5 0 014 18.5" />
  </>,
);
export const IconCode = svg(
  <>
    <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
  </>,
);
export const IconHelp = svg(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.2a2.6 2.6 0 015 1c0 1.7-2.5 2-2.5 3.8" />
    <circle cx="12" cy="17.3" r="0.9" fill="currentColor" stroke="none" />
  </>,
);
export const IconPlus = svg(<path d="M12 5v14M5 12h14" />);
export const IconTrash = svg(
  <>
    <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
    <path d="M10 11v6M14 11v6" />
  </>,
);
export const IconCopy = svg(
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M15 5.5A2.5 2.5 0 0012.5 3H6a2 2 0 00-2 2v9" />
  </>,
);
export const IconDownload = svg(
  <>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M4 20h16" />
  </>,
);
export const IconUpload = svg(
  <>
    <path d="M12 16V4" />
    <path d="M7 9l5-5 5 5" />
    <path d="M4 20h16" />
  </>,
);
export const IconUndo = svg(
  <>
    <path d="M9 7L4 12l5 5" />
    <path d="M4 12h9a6 6 0 016 6v1" />
  </>,
);
export const IconRedo = svg(
  <>
    <path d="M15 7l5 5-5 5" />
    <path d="M20 12h-9a6 6 0 00-6 6v1" />
  </>,
);
export const IconCheck = svg(<path d="M4 12.5l5 5L20 6.5" />);
export const IconAlert = svg(
  <>
    <path d="M12 4l9 16H3L12 4z" />
    <path d="M12 10v5" />
    <circle cx="12" cy="18" r="0.9" fill="currentColor" stroke="none" />
  </>,
);
export const IconInfo = svg(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6" />
    <circle cx="12" cy="7.7" r="0.9" fill="currentColor" stroke="none" />
  </>,
);
export const IconClose = svg(<path d="M6 6l12 12M18 6L6 18" />);
export const IconSave = svg(
  <>
    <path d="M5 3h11l3 3v15H5V3z" />
    <path d="M8 3v6h8V3M8 21v-7h8v7" />
  </>,
);
export const IconFolder = svg(<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />);
export const IconFilePlus = svg(
  <>
    <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6z" />
    <path d="M14 3v6h6M12 12v6M9 15h6" />
  </>,
);
export const IconSearch = svg(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5L21 21" />
  </>,
);
export const IconDice = svg(
  <>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
  </>,
);
export const IconSun = svg(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" />
  </>,
);
export const IconFlag = svg(
  <>
    <path d="M6 21V4" />
    <path d="M6 4h11l-2 4 2 4H6" />
  </>,
);
export const IconDrop = svg(<path d="M12 3c3.5 4 6 6.6 6 9.5A6 6 0 016 12.5C6 9.6 8.5 7 12 3z" />);
export const IconTheme = svg(
  <>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
  </>,
);
export const IconChevron = svg(<path d="M9 6l6 6-6 6" />);
export const IconDatabase = svg(
  <>
    <ellipse cx="12" cy="6" rx="7.5" ry="3" />
    <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
    <path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
  </>,
);
export const IconPuzzle = svg(
  <>
    <path d="M9 4.5a2 2 0 114 0V6h3a1.5 1.5 0 011.5 1.5v3H19a2 2 0 110 4h-1.5v3A1.5 1.5 0 0116 19h-3v-1.5a2 2 0 10-4 0V19H6a1.5 1.5 0 01-1.5-1.5v-3H3a2 2 0 110-4h1.5v-3A1.5 1.5 0 016 6h3V4.5z" />
  </>,
);

/* ------------------------------------------------------------------ layout */
export function Card({
  title,
  actions,
  children,
  flush,
  right,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  right?: ReactNode;
}) {
  return (
    <section className="card">
      {(title || actions) && (
        <header className="card__head">
          {title && <h2>{title}</h2>}
          {right}
          <span className="spacer" />
          {actions && <div className="btn-row">{actions}</div>}
        </header>
      )}
      <div className={flush ? 'card__body card__body--flush' : 'card__body'}>{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  mono,
  id,
  list,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  id?: string;
  list?: string;
  maxLength?: number;
}) {
  return (
    <input
      id={id}
      className={mono ? 'input input--mono' : 'input'}
      value={value}
      placeholder={placeholder}
      list={list}
      maxLength={maxLength}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      spellCheck={false}
      autoComplete="off"
    />
  );
}

export function NumberInput({
  value,
  onChange,
  step = 1,
  min,
  max,
  placeholder,
  id,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  id?: string;
}) {
  return (
    <input
      id={id}
      type="number"
      className="input input--number"
      value={value ?? ''}
      step={step}
      min={min}
      max={max}
      placeholder={placeholder}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') return onChange(null);
        const n = Number(raw);
        onChange(Number.isFinite(n) ? n : null);
      }}
    />
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  id,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  id?: string;
}) {
  return (
    <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: ReactNode;
  id?: string;
}) {
  return (
    <label className={checked ? 'toggle toggle--on' : 'toggle'}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle__track" />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Chip({
  children,
  onRemove,
  accent,
  title,
}: {
  children: ReactNode;
  onRemove?: () => void;
  accent?: boolean;
  title?: string;
}) {
  return (
    <span className={accent ? 'chip chip--accent' : 'chip'} title={title}>
      {children}
      {onRemove && (
        <button type="button" className="chip__x" onClick={onRemove} aria-label="remove">
          ×
        </button>
      )}
    </span>
  );
}

export function Badge({ tone = 'muted', children }: { tone?: 'error' | 'warning' | 'info' | 'accent' | 'muted'; children: ReactNode }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="stat">
      <div className="stat__label">{label}</div>
      <div className="stat__value">{value}</div>
      {hint && <div className="stat__hint">{hint}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ modal */
export function Modal({
  title,
  children,
  onClose,
  footer,
  wide,
}: {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" ref={ref} style={wide ? { width: 'min(1040px, 100%)' } : undefined} role="dialog" aria-modal="true">
        <header className="modal__head">
          <h3>{title}</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <button type="button" className="btn btn--ghost btn--icon" onClick={onClose} aria-label="close">
            <IconClose size={16} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ toast */
interface ToastItem {
  id: number;
  message: string;
  kind: 'ok' | 'err';
}

const ToastContext = createContext<(message: string, kind?: 'ok' | 'err') => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const push = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    const id = ++seq.current;
    setItems((cur) => [...cur, { id, message, kind }]);
    setTimeout(() => setItems((cur) => cur.filter((i) => i.id !== id)), 2600);
  }, []);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {items.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`} role="status">
          {t.message}
        </div>
      ))}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
