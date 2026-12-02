import { useState } from 'react';
import { Card, Field, TextInput, NumberInput, IconPlus, IconTrash } from './primitives';
import { PlantPicker } from './pickers';
import { useEditor } from '../core/store';
import { uid } from '../core/defaults';
import type { Dict } from '../i18n';
import type { GridPlacement } from '../core/types';

type Kind = 'plants' | 'gridItems' | 'zombies';

export function InitialTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [pickerFor, setPickerFor] = useState<Kind | null>(null);

  const addRow = (kind: Kind, type = '') =>
    update((p) => {
      p.initial[kind].push({ id: uid('i'), type, x: 0, y: 0 });
    });

  const removeRow = (kind: Kind, id: string) =>
    update((p) => {
      p.initial[kind] = p.initial[kind].filter((r) => r.id !== id);
    });

  const patchRow = (kind: Kind, id: string, patch: Partial<GridPlacement>, coalesce?: string) =>
    update((p) => {
      const row = p.initial[kind].find((r) => r.id === id);
      if (row) Object.assign(row, patch);
    }, coalesce);

  const sections: { kind: Kind; title: string; hint: string; plantPicker: boolean }[] = [
    { kind: 'plants', title: t.initial.plants, hint: t.initial.hintPlant, plantPicker: true },
    { kind: 'gridItems', title: t.initial.gridItems, hint: t.initial.hintGrid, plantPicker: false },
    { kind: 'zombies', title: t.initial.zombies, hint: t.initial.hintZombie, plantPicker: false },
  ];

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.initial.title}</h1>
          <p className="page__sub">{t.initial.subtitle}</p>
        </div>
      </div>

      {sections.map((section) => (
        <Card
          key={section.kind}
          title={`${section.title} (${project.initial[section.kind].length})`}
          actions={
            <>
              <button type="button" className="btn btn--sm" onClick={() => addRow(section.kind)}>
                <IconPlus size={14} /> {t.initial.add}
              </button>
              {section.plantPicker && (
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => setPickerFor(section.kind)}>
                  {t.seedbank.pickPlants}
                </button>
              )}
            </>
          }
        >
          {project.initial[section.kind].length === 0 ? (
            <p className="faint small" style={{ margin: 0 }}>
              {t.initial.empty} · {section.hint}
            </p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {project.initial[section.kind].map((row) => (
                <div key={row.id} className="zrow" style={{ gridTemplateColumns: 'minmax(140px, 1fr) 90px 90px 30px' }}>
                  <TextInput
                    mono
                    value={row.type}
                    placeholder={section.hint}
                    onChange={(v) => patchRow(section.kind, row.id, { type: v }, `init.${row.id}.type`)}
                  />
                  <Field label="X">
                    <NumberInput
                      value={row.x}
                      min={-9}
                      max={50}
                      onChange={(v) => patchRow(section.kind, row.id, { x: v ?? 0 }, `init.${row.id}.x`)}
                    />
                  </Field>
                  <Field label="Y">
                    <NumberInput
                      value={row.y}
                      min={-1}
                      max={6}
                      onChange={(v) => patchRow(section.kind, row.id, { y: v ?? 0 }, `init.${row.id}.y`)}
                    />
                  </Field>
                  <button type="button" className="btn btn--sm btn--ghost btn--icon" onClick={() => removeRow(section.kind, row.id)}>
                    <IconTrash size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      ))}

      {pickerFor && (
        <PlantPicker
          t={t}
          selected={[...new Set(project.initial.plants.map((p) => p.type))]}
          onToggle={(code) => {
            update((p) => {
              const existing = p.initial.plants.findIndex((row) => row.type === code);
              if (existing >= 0) p.initial.plants.splice(existing, 1);
              else p.initial.plants.push({ id: uid('p'), type: code, x: 0, y: 0 });
            });
          }}
          onClose={() => setPickerFor(null)}
        />
      )}
    </div>
  );
}
