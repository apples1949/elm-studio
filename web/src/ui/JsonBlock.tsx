import { useState } from 'react';
import { Badge, IconTrash } from './primitives';
import type { Dict } from '../i18n';
import type { Json } from '../core/types';

function summarize(value: Json): { title: string; detail: string } {
  const objclass = typeof value.objclass === 'string' ? value.objclass : '?';
  const aliases = Array.isArray(value.aliases) ? value.aliases.join(', ') : '';
  return { title: objclass, detail: aliases };
}

/**
 * Textarea that only commits valid JSON, keeping the raw text while editing.
 * Shared by the advanced-modules and wave-event editors.
 */
export function JsonBlock({
  value,
  onChange,
  t,
  label,
  onRemove,
  height = 160,
  extra,
}: {
  value: Json;
  onChange: (next: Json) => void;
  t: Dict;
  label?: string;
  onRemove?: () => void;
  height?: number;
  extra?: React.ReactNode;
}) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const meta = summarize(value);

  const commit = (raw: string) => {
    setText(raw);
    setDirty(true);
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('必须是 JSON 对象');
      }
      onChange(parsed as Json);
      setError('');
      setDirty(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="card" style={{ background: 'var(--bg-card-2)', marginBottom: 10 }}>
      <div className="card__head" style={{ padding: '8px 12px' }}>
        <Badge tone="muted">{meta.title}</Badge>
        {meta.detail && <span className="faint small mono">{meta.detail}</span>}
        {label && <span className="faint small">{label}</span>}
        <span style={{ flex: 1 }} />
        {extra}
        {dirty && <Badge tone="warning">{t.advanced.jsonInvalid}</Badge>}
        {onRemove && (
          <button type="button" className="btn btn--sm btn--ghost btn--icon" onClick={onRemove}>
            <IconTrash size={14} />
          </button>
        )}
      </div>
      <div style={{ padding: 10 }}>
        <textarea
          className="code-area"
          style={{ minHeight: height, fontSize: 11.5 }}
          spellCheck={false}
          value={text}
          onChange={(e) => commit(e.target.value)}
        />
        {error && (
          <p className="small" style={{ color: 'var(--danger)', margin: '6px 0 0' }}>
            {t.advanced.jsonInvalid}: {error}
          </p>
        )}
      </div>
    </div>
  );
}
