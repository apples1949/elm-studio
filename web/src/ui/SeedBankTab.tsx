import { useState } from 'react';
import { Card, Field, NumberInput, Select, Toggle, Chip, IconPlus, IconTrash } from './primitives';
import { PlantPicker } from './pickers';
import { useEditor } from '../core/store';
import type { Dict } from '../i18n';
import type { SeedSelectionMethod } from '../core/types';

type ListKey = 'presetPlants' | 'includeList' | 'excludeList' | 'conveyor';

export function SeedBankTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [picker, setPicker] = useState<ListKey | null>(null);
  const sb = project.seedBank;

  const listFor = (key: ListKey): string[] => (key === 'conveyor' ? sb.conveyor.plants : sb[key]);

  const toggleIn = (key: ListKey, code: string) => {
    update((p) => {
      const target = key === 'conveyor' ? p.seedBank.conveyor.plants : p.seedBank[key];
      const i = target.indexOf(code);
      if (i >= 0) target.splice(i, 1);
      else target.push(code);
    });
  };

  const removeFrom = (key: ListKey, code: string) => {
    update((p) => {
      const target = key === 'conveyor' ? p.seedBank.conveyor.plants : p.seedBank[key];
      const i = target.indexOf(code);
      if (i >= 0) target.splice(i, 1);
    });
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.seedbank.title}</h1>
          <p className="page__sub">{t.seedbank.subtitle}</p>
        </div>
      </div>

      <Card title={t.seedbank.enabled}>
        <div className="grid grid--2">
          <Field label={t.seedbank.enabled}>
            <Toggle
              checked={sb.enabled}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.enabled = v;
                })
              }
              label={sb.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.seedbank.method}>
            <Select<SeedSelectionMethod>
              value={sb.selectionMethod}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.selectionMethod = v;
                })
              }
              options={[
                { value: 'chooser', label: t.seedbank.methodChooser },
                { value: 'include', label: t.seedbank.methodInclude },
                { value: 'exclude', label: t.seedbank.methodExclude },
                { value: 'preset', label: t.seedbank.methodPreset },
              ]}
            />
          </Field>
        </div>
      </Card>

      <Card
        title={t.seedbank.preset}
        actions={
          <button type="button" className="btn btn--sm" onClick={() => setPicker('presetPlants')}>
            <IconPlus size={14} /> {t.seedbank.pickPlants}
          </button>
        }
      >
        <div className="chips">
          {sb.presetPlants.length === 0 && <span className="faint small">{t.seedbank.empty}</span>}
          {sb.presetPlants.map((p) => (
            <Chip key={p} accent onRemove={() => removeFrom('presetPlants', p)}>
              {p}
            </Chip>
          ))}
        </div>
      </Card>

      <Card
        title={t.seedbank.include}
        actions={
          <button type="button" className="btn btn--sm" onClick={() => setPicker('includeList')}>
            <IconPlus size={14} /> {t.seedbank.pickPlants}
          </button>
        }
      >
        <div className="chips">
          {sb.includeList.length === 0 && <span className="faint small">{t.seedbank.empty}</span>}
          {sb.includeList.map((p) => (
            <Chip key={p} onRemove={() => removeFrom('includeList', p)}>
              {p}
            </Chip>
          ))}
        </div>
      </Card>

      <Card
        title={t.seedbank.exclude}
        actions={
          <button type="button" className="btn btn--sm" onClick={() => setPicker('excludeList')}>
            <IconPlus size={14} /> {t.seedbank.pickPlants}
          </button>
        }
      >
        <div className="chips">
          {sb.excludeList.length === 0 && <span className="faint small">{t.seedbank.empty}</span>}
          {sb.excludeList.map((p) => (
            <Chip key={p} onRemove={() => removeFrom('excludeList', p)}>
              {p}
            </Chip>
          ))}
        </div>
      </Card>

      <Card
        title={t.seedbank.conveyor}
        actions={
          <button type="button" className="btn btn--sm" onClick={() => setPicker('conveyor')}>
            <IconPlus size={14} /> {t.seedbank.pickPlants}
          </button>
        }
      >
        <div className="grid grid--3" style={{ marginBottom: 14 }}>
          <Field label={t.seedbank.conveyor}>
            <Toggle
              checked={sb.conveyor.enabled}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.enabled = v;
                  if (v) p.seedBank.enabled = true;
                })
              }
              label={sb.conveyor.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.seedbank.conveyorSpeed}>
            <NumberInput
              value={sb.conveyor.speed}
              step={0.1}
              min={0.1}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.speed = v ?? 2.5;
                }, 'cv.speed')
              }
            />
          </Field>
          <Field label={t.seedbank.conveyorPackets}>
            <NumberInput
              value={sb.conveyor.maxPackets}
              min={1}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.maxPackets = v ?? 8;
                }, 'cv.packets')
              }
            />
          </Field>
        </div>
        <div className="chips">
          {sb.conveyor.plants.length === 0 && <span className="faint small">{t.seedbank.empty}</span>}
          {sb.conveyor.plants.map((p, i) => (
            <span className="chip" key={`${p}-${i}`}>
              <span className="faint">{i + 1}.</span> {p}
              <button type="button" className="chip__x" onClick={() => removeFrom('conveyor', p)}>
                <IconTrash size={12} />
              </button>
            </span>
          ))}
        </div>
      </Card>

      {picker && (
        <PlantPicker
          t={t}
          selected={listFor(picker)}
          onToggle={(code) => toggleIn(picker, code)}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
