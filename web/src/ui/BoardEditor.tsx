import { useMemo, useState } from 'react';
import { Card, Field, Select, TextInput, IconTrash } from './primitives';
import { PlantPicker } from './pickers';
import { GridItemPicker } from './GridItemPicker';
import { useEditor } from '../core/store';
import { gridItemLabel } from '../core/libraries';
import { uid } from '../core/defaults';
import type { Dict } from '../i18n';
import type { GridPlacement } from '../core/types';

type Kind = 'plants' | 'gridItems' | 'zombies';

const ROWS = 5;
const COLS = 9;

/**
 * 5x9 board where cells toggle an initial placement.  The list editor below the
 * board still owns the fine-grained fields (x/y/type).
 */
export function BoardEditor({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [kind, setKind] = useState<Kind>('plants');
  const [currentType, setCurrentType] = useState('sunflower');
  const [plantPicker, setPlantPicker] = useState(false);
  const [gridPicker, setGridPicker] = useState(false);

  const placements = project.initial[kind];
  const index = useMemo(() => {
    const map = new Map<string, GridPlacement>();
    for (const row of placements) map.set(`${row.x},${row.y}`, row);
    return map;
  }, [placements]);

  const kindLabel: Record<Kind, string> = {
    plants: t.initial.plants,
    gridItems: t.initial.gridItems,
    zombies: t.initial.zombies,
  };

  const clearKind = () =>
    update((p) => {
      p.initial[kind] = [];
    });

  const toggleCell = (x: number, y: number) => {
    update((p) => {
      const list = p.initial[kind];
      const at = list.findIndex((row) => row.x === x && row.y === y);
      if (at >= 0) {
        list.splice(at, 1);
        return;
      }
      const type = currentType.trim();
      if (!type) return;
      list.push({ id: uid('b'), type, x, y });
    });
  };

  return (
    <Card
      title={t.initial.board}
      actions={
        <button type="button" className="btn btn--sm btn--danger" onClick={clearKind}>
          <IconTrash size={14} /> {t.initial.boardClear}
        </button>
      }
    >
      <p className="faint small" style={{ marginTop: 0 }}>
        {t.initial.boardHint}
      </p>
      <div className="grid grid--3" style={{ marginBottom: 12 }}>
        <Field label={t.initial.boardKind}>
          <Select<Kind>
            value={kind}
            onChange={(next) => {
              setKind(next);
              if (next === 'gridItems') setCurrentType(project.initial.gridItems[0]?.type ?? 'gravestone');
              else if (next === 'zombies') setCurrentType(project.initial.zombies[0]?.type ?? 'tutorial');
              else setCurrentType(project.initial.plants[0]?.type ?? 'sunflower');
            }}
            options={[
              { value: 'plants', label: `${t.initial.plants} (${project.initial.plants.length})` },
              { value: 'gridItems', label: `${t.initial.gridItems} (${project.initial.gridItems.length})` },
              { value: 'zombies', label: `${t.initial.zombies} (${project.initial.zombies.length})` },
            ]}
          />
        </Field>
        <Field label={t.initial.boardType} hint={kind === 'gridItems' ? gridItemLabel(currentType) : undefined}>
          <div className="row row--tight" style={{ gap: 6 }}>
            <TextInput mono value={currentType} onChange={setCurrentType} placeholder="codename" />
            {kind === 'plants' && (
              <button type="button" className="btn btn--sm" onClick={() => setPlantPicker(true)}>
                {t.seedbank.pickPlants}
              </button>
            )}
            {kind === 'gridItems' && (
              <button type="button" className="btn btn--sm" onClick={() => setGridPicker(true)}>
                {t.gridItems.title}
              </button>
            )}
          </div>
        </Field>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
          gap: 4,
          userSelect: 'none',
        }}
      >
        {Array.from({ length: ROWS * COLS }, (_, cell) => {
          const x = cell % COLS;
          const y = Math.floor(cell / COLS);
          const row = index.get(`${x},${y}`);
          const filled = !!row;
          return (
            <button
              type="button"
              key={`${x}-${y}`}
              onClick={() => toggleCell(x, y)}
              title={filled ? `${row?.type} (${x}, ${y})` : `(${x}, ${y})`}
              style={{
                aspectRatio: '1 / 1',
                minHeight: 46,
                borderRadius: 8,
                border: filled ? '1px solid var(--accent)' : '1px dashed var(--line-strong)',
                background: filled ? 'var(--accent-dim)' : 'var(--bg-input)',
                color: filled ? 'var(--text)' : 'var(--text-faint)',
                fontSize: 10,
                lineHeight: 1.15,
                padding: 2,
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              {filled ? (row?.type ?? '').slice(0, 10) : `${x},${y}`}
            </button>
          );
        })}
      </div>
      <p className="faint small" style={{ marginBottom: 0, marginTop: 8 }}>
        {kindLabel[kind]} · {placements.length}
      </p>

      {plantPicker && (
        <PlantPicker
          t={t}
          selected={[]}
          onToggle={(code) => {
            setCurrentType(code);
            setPlantPicker(false);
          }}
          onClose={() => setPlantPicker(false)}
        />
      )}
      {gridPicker && (
        <GridItemPicker
          t={t}
          selected={currentType}
          onPick={(code) => setCurrentType(code)}
          onClose={() => setGridPicker(false)}
        />
      )}
    </Card>
  );
}
