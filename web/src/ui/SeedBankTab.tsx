import { useState } from 'react';
import { Card, Field, NumberInput, Select, Toggle, Chip, IconPlus, IconTrash } from './primitives';
import { PlantPicker } from './pickers';
import { useEditor } from '../core/store';
import { createConveyorPlant } from '../core/defaults';
import type { Dict } from '../i18n';
import type { ConveyorPlant, SeedSelectionMethod } from '../core/types';

type PlantListKey = 'presetPlants' | 'includeList' | 'excludeList';

export function SeedBankTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [picker, setPicker] = useState<PlantListKey | 'conveyor' | null>(null);
  const sb = project.seedBank;
  const cv = sb.conveyor;

  const removeFrom = (key: PlantListKey, code: string) => {
    update((p) => {
      const target = p.seedBank[key];
      const i = target.indexOf(code);
      if (i >= 0) target.splice(i, 1);
    });
  };

  const togglePlant = (key: PlantListKey, code: string) => {
    update((p) => {
      const target = p.seedBank[key];
      const i = target.indexOf(code);
      if (i >= 0) target.splice(i, 1);
      else target.push(code);
    });
  };

  const patchConveyor = (id: string, patch: Partial<ConveyorPlant>, coalesce?: string) => {
    update((p) => {
      const item = p.seedBank.conveyor.plants.find((x) => x.id === id);
      if (item) Object.assign(item, patch);
    }, coalesce);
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
              checked={cv.enabled}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.enabled = v;
                  if (v) p.seedBank.enabled = true;
                })
              }
              label={cv.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.seedbank.conveyorSpeed}>
            <NumberInput
              value={cv.speed}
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
              value={cv.maxPackets}
              min={1}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.maxPackets = v ?? 8;
                }, 'cv.packets')
              }
            />
          </Field>
        </div>

        {cv.plants.length === 0 && <span className="faint small">{t.seedbank.empty}</span>}

        {cv.plants.length > 0 && (
          <div className="table-wrap" style={{ maxHeight: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 30 }}>#</th>
                  <th>{t.reference.plants}</th>
                  <th style={{ width: 90 }}>Weight</th>
                  <th style={{ width: 90 }}>Max</th>
                  <th style={{ width: 90 }} title="MaxCountCooldownSeconds">
                    CD (s)
                  </th>
                  <th style={{ width: 100 }} title="MaxWeightFactor">
                    W.Factor
                  </th>
                  <th style={{ width: 90 }} title="MaxDelivered">
                    Max 总
                  </th>
                  <th style={{ width: 70 }} title="ForceBoosted">
                    强化
                  </th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {cv.plants.map((plant, index) => (
                  <tr key={plant.id} style={{ cursor: 'default' }}>
                    <td className="num faint">{index + 1}</td>
                    <td className="mono">{plant.type}</td>
                    <td>
                      <NumberInput
                        value={plant.weight}
                        min={0}
                        onChange={(v) => patchConveyor(plant.id, { weight: v }, `cv.w.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxCount}
                        min={0}
                        onChange={(v) => patchConveyor(plant.id, { maxCount: v }, `cv.m.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxCountCooldownSeconds}
                        min={0}
                        step={0.5}
                        onChange={(v) =>
                          patchConveyor(plant.id, { maxCountCooldownSeconds: v }, `cv.cd.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxWeightFactor}
                        min={0}
                        step={0.1}
                        onChange={(v) =>
                          patchConveyor(plant.id, { maxWeightFactor: v }, `cv.wf.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxDelivered}
                        min={0}
                        onChange={(v) => patchConveyor(plant.id, { maxDelivered: v }, `cv.md.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <Toggle
                        checked={plant.forceBoosted}
                        onChange={(v) => patchConveyor(plant.id, { forceBoosted: v })}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn--sm btn--ghost btn--icon"
                        onClick={() =>
                          update((p) => {
                            p.seedBank.conveyor.plants = p.seedBank.conveyor.plants.filter(
                              (x) => x.id !== plant.id,
                            );
                          })
                        }
                      >
                        <IconTrash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="faint small" style={{ marginBottom: 0, marginTop: 8 }}>
          留空 = 使用引擎默认值（Weight 1 / MaxCount 0 / 不强化）
        </p>
      </Card>

      {picker === 'conveyor' && (
        <PlantPicker
          t={t}
          selected={cv.plants.map((p) => p.type)}
          onToggle={(code) =>
            update((p) => {
              const list = p.seedBank.conveyor.plants;
              const i = list.findIndex((x) => x.type === code);
              if (i >= 0) list.splice(i, 1);
              else list.push(createConveyorPlant(code));
            })
          }
          onClose={() => setPicker(null)}
        />
      )}

      {picker && picker !== 'conveyor' && (
        <PlantPicker
          t={t}
          selected={sb[picker]}
          onToggle={(code) => togglePlant(picker, code)}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
