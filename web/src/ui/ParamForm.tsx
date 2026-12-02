import { useState } from 'react';
import { Field, NumberInput, TextInput, Toggle, Badge } from './primitives';
import { JsonBlock } from './JsonBlock';
import { fieldsOf } from '../core/moduleLibrary';
import type { Dict } from '../i18n';
import type { Json } from '../core/types';

/**
 * Auto-generated editor for a module's `objdata`.
 *
 * Primitives become real controls, arrays/objects fall back to a JSON editor so
 * nothing is unreachable.  Values keep their original type.
 */
export function ParamForm({
  t,
  value,
  onChange,
  columns = 3,
  maxFields = 40,
}: {
  t: Dict;
  value: Json;
  onChange: (next: Json) => void;
  columns?: number;
  maxFields?: number;
}) {
  const [jsonMode, setJsonMode] = useState(false);
  const fields = fieldsOf(value);

  const patch = (key: string, next: unknown) => {
    const copy = structuredClone(value);
    if (next === null || next === undefined) delete copy[key];
    else copy[key] = next as Json[keyof Json];
    onChange(copy);
  };

  return (
    <div>
      <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 8 }}>
        <span className="faint small">{fields.length} 个字段</span>
        <button
          type="button"
          className={jsonMode ? 'btn btn--sm btn--primary' : 'btn btn--sm btn--ghost'}
          onClick={() => setJsonMode((v) => !v)}
        >
          {jsonMode ? t.advanced.formView : t.advanced.jsonView}
        </button>
      </div>

      {jsonMode ? (
        <JsonBlock t={t} value={value} onChange={onChange} height={180} />
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: 10,
            }}
          >
            {fields.slice(0, maxFields).map((field) => {
              const raw = (value as Record<string, unknown>)[field.key];
              if (field.type === 'boolean') {
                return (
                  <Field key={field.key} label={field.label}>
                    <Toggle
                      checked={Boolean(raw)}
                      onChange={(next) => patch(field.key, next)}
                      label={raw ? t.common.yes : t.common.no}
                    />
                  </Field>
                );
              }
              if (field.type === 'number') {
                return (
                  <Field key={field.key} label={field.label} hint={field.key}>
                    <NumberInput
                      value={typeof raw === 'number' ? raw : null}
                      onChange={(next) => patch(field.key, next ?? 0)}
                    />
                  </Field>
                );
              }
              if (field.type === 'string') {
                return (
                  <Field key={field.key} label={field.label} hint={field.key}>
                    <TextInput mono value={String(raw ?? '')} onChange={(next) => patch(field.key, next)} />
                  </Field>
                );
              }
              return (
                <div key={field.key} style={{ gridColumn: '1 / -1' }}>
                  <Field
                    label={
                      <>
                        {field.label} <Badge tone="muted">{field.type}</Badge>
                      </>
                    }
                    hint={field.key}
                  >
                    <JsonBlock
                      t={t}
                      value={(raw ?? (field.type === 'array' ? [] : {})) as Json}
                      height={120}
                      onChange={(next) => patch(field.key, next)}
                    />
                  </Field>
                </div>
              );
            })}
          </div>
          {fields.length === 0 && <p className="faint small">{t.advanced.emptyFields}</p>}
          {fields.length > maxFields && (
            <p className="faint small">
              {t.advanced.moreFields.replace('{n}', String(fields.length - maxFields))}
            </p>
          )}
        </>
      )}
    </div>
  );
}
