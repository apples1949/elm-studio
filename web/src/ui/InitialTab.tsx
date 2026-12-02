import { useState } from 'react';
import { Card, Field, TextInput, NumberInput, IconPlus, IconTrash } from './primitives';
import { PlantPicker } from './pickers';
import { GridItemPicker } from './GridItemPicker';
import { BoardEditor } from './BoardEditor';
import { useEditor } from '../core/store';
import { createPowerTile, uid } from '../core/defaults';
import type { Dict } from '../i18n';
import type { GridPlacement } from '../core/types';

type Kind = 'plants' | 'gridItems' | 'zombies';

export function InitialTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [pickerFor, setPickerFor] = useState<Kind | null>(null);
  const [gridPickerFor, setGridPickerFor] = useState<string | null>(null);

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

      <BoardEditor t={t} />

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
                  <div className="row row--tight" style={{ gap: 6 }}>
                    <TextInput
                      mono
                      value={row.type}
                      placeholder={section.hint}
                      onChange={(v) => patchRow(section.kind, row.id, { type: v }, `init.${row.id}.type`)}
                    />
                    {section.kind === 'gridItems' && (
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => setGridPickerFor(row.id)}
                        title={t.gridItems.pick}
                      >
                        {t.gridItems.title}
                      </button>
                    )}
                  </div>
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

      <Card
        title={`${t.initial.powerTiles} (${project.initial.powerTiles.length})`}
        actions={
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              update((p) => {
                p.initial.powerTiles.push(createPowerTile());
              })
            }
          >
            <IconPlus size={14} /> {t.initial.add}
          </button>
        }
      >
        {project.initial.powerTiles.length === 0 ? (
          <p className="faint small" style={{ margin: 0 }}>
            {t.initial.empty} · alpha / beta / gamma / delta / epsilon
          </p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {project.initial.powerTiles.map((tile) => (
              <div key={tile.id} className="zrow" style={{ gridTemplateColumns: '120px 80px 80px 110px 30px' }}>
                <select
                  className="select"
                  value={tile.group}
                  onChange={(e) =>
                    update((p) => {
                      const row = p.initial.powerTiles.find((x) => x.id === tile.id);
                      if (row) row.group = e.target.value;
                    })
                  }
                  title={t.initial.powerGroup}
                >
                  {['alpha', 'beta', 'gamma', 'delta', 'epsilon'].map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
                <NumberInput
                  value={tile.x}
                  min={0}
                  max={8}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.initial.powerTiles.find((x) => x.id === tile.id);
                      if (row) row.x = v ?? 0;
                    }, `tile.${tile.id}.x`)
                  }
                />
                <NumberInput
                  value={tile.y}
                  min={0}
                  max={4}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.initial.powerTiles.find((x) => x.id === tile.id);
                      if (row) row.y = v ?? 0;
                    }, `tile.${tile.id}.y`)
                  }
                />
                <NumberInput
                  value={tile.propagationDelay}
                  step={0.05}
                  min={0}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.initial.powerTiles.find((x) => x.id === tile.id);
                      if (row) row.propagationDelay = v ?? 0.25;
                    }, `tile.${tile.id}.d`)
                  }
                />
                <button
                  type="button"
                  className="btn btn--sm btn--ghost btn--icon"
                  onClick={() =>
                    update((p) => {
                      p.initial.powerTiles = p.initial.powerTiles.filter((x) => x.id !== tile.id);
                    })
                  }
                >
                  <IconTrash size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {gridPickerFor && (
        <GridItemPicker
          t={t}
          selected={project.initial.gridItems.find((row) => row.id === gridPickerFor)?.type}
          onClose={() => setGridPickerFor(null)}
          onPick={(code) => {
            update((p) => {
              const row = p.initial.gridItems.find((r) => r.id === gridPickerFor);
              if (row) row.type = code;
            });
          }}
        />
      )}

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
