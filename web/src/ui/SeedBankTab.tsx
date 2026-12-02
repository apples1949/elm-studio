import { useMemo, useState } from 'react';
import {
  Card,
  Field,
  NumberInput,
  Select,
  Toggle,
  Chip,
  Badge,
  IconPlus,
  IconTrash,
} from './primitives';
import { PlantPicker } from './pickers';
import { useEditor } from '../core/store';
import {
  createConveyorDropDelay,
  createConveyorPlant,
  createConveyorSpeedCondition,
} from '../core/defaults';
import { validate } from '../core/validate';
import type { Dict } from '../i18n';
import type { ConveyorPlant, SeedSelectionMethod } from '../core/types';

type PlantListKey = 'presetPlants' | 'includeList' | 'excludeList';

export function SeedBankTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [picker, setPicker] = useState<PlantListKey | 'conveyor' | null>(null);
  const sb = project.seedBank;
  const cv = sb.conveyor;

  const issues = useMemo(
    () => validate(project).filter((issue) => issue.tab === 'seedbank'),
    [project],
  );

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

  const patchConveyorPlant = (id: string, patch: Partial<ConveyorPlant>, coalesce?: string) => {
    update((p) => {
      const item = p.seedBank.conveyor.plants.find((x) => x.id === id);
      if (item) Object.assign(item, patch);
    }, coalesce);
  };

  const duplicatePlant = (plant: ConveyorPlant) =>
    update((p) => {
      const index = p.seedBank.conveyor.plants.findIndex((x) => x.id === plant.id);
      const copy = { ...createConveyorPlant(plant.type), ...plant, id: createConveyorPlant().id };
      p.seedBank.conveyor.plants.splice(index + 1, 0, copy);
    });

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.seedbank.title}</h1>
          <p className="page__sub">{t.seedbank.subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone={issues.some((i) => i.severity === 'error') ? 'error' : issues.length ? 'warning' : 'accent'}>
            {issues.length ? `${issues.length} ${t.status.warnings.replace('{n}', '')}` : t.status.ok}
          </Badge>
        </div>
      </div>

      {issues.length > 0 && (
        <Card title={t.overview.checks}>
          {issues.map((issue, index) => (
            <div className="issue" key={`${issue.title}-${index}`}>
              <Badge tone={issue.severity === 'error' ? 'error' : issue.severity === 'warning' ? 'warning' : 'info'}>
                {t.severity[issue.severity]}
              </Badge>
              <div className="issue__body">
                <div className="issue__title">{issue.title}</div>
                {issue.detail && <div className="issue__detail">{issue.detail}</div>}
              </div>
            </div>
          ))}
        </Card>
      )}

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

      {/* ---------------------------------------------------------- conveyor */}
      <Card
        title={`${t.seedbank.conveyor} · ${cv.plants.length}`}
        actions={
          <>
            <button type="button" className="btn btn--sm" onClick={() => setPicker('conveyor')}>
              <IconPlus size={14} /> {t.seedbank.pickPlants}
            </button>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              disabled={cv.plants.length === 0}
              onClick={() =>
                update((p) => {
                  const template = p.seedBank.conveyor.plants[0];
                  if (!template) return;
                  p.seedBank.conveyor.plants = p.seedBank.conveyor.plants.map((plant) => ({
                    ...createConveyorPlant(plant.type),
                    ...plant,
                    weight: template.weight,
                    minCount: template.minCount,
                    maxCount: template.maxCount,
                    minWeightFactor: template.minWeightFactor,
                    maxWeightFactor: template.maxWeightFactor,
                    forceBoosted: template.forceBoosted,
                  }));
                })
              }
              title={t.seedbank.conveyorApplyAll}
            >
              {t.seedbank.conveyorApplyAll}
            </button>
          </>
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
          <Field label={t.seedbank.manualPackets} hint="ManualPacketSpawning">
            <Toggle
              checked={cv.manualPacketSpawning}
              onChange={(v) =>
                update((p) => {
                  p.seedBank.conveyor.manualPacketSpawning = v;
                })
              }
              label={cv.manualPacketSpawning ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.seedbank.conditions} hint={t.seedbank.conveyorPacketsHint}>
            <div className="row row--tight" style={{ minHeight: 36 }}>
              <Badge tone="muted">{cv.speedConditions.length} 速度条件</Badge>
              <Badge tone="muted">{cv.dropDelayConditions.length} 延迟条件</Badge>
            </div>
          </Field>
        </div>

        <div className="section-title">{t.seedbank.speedConditions}</div>
        <div className="table-wrap" style={{ maxHeight: 'none', marginBottom: 8 }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>#</th>
                <th>{t.seedbank.speed}</th>
                <th>{t.seedbank.maxPackets}</th>
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {cv.speedConditions.map((condition, index) => (
                <tr key={condition.id} style={{ cursor: 'default' }}>
                  <td className="num faint">{index + 1}</td>
                  <td>
                    <NumberInput
                      value={condition.speed}
                      step={0.1}
                      min={0}
                      onChange={(v) =>
                        update((p) => {
                          const row = p.seedBank.conveyor.speedConditions.find((x) => x.id === condition.id);
                          if (row) row.speed = v;
                        }, `cs.speed.${condition.id}`)
                      }
                    />
                  </td>
                  <td>
                    <NumberInput
                      value={condition.maxPackets}
                      min={0}
                      onChange={(v) =>
                        update((p) => {
                          const row = p.seedBank.conveyor.speedConditions.find((x) => x.id === condition.id);
                          if (row) row.maxPackets = v;
                        }, `cs.max.${condition.id}`)
                      }
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--sm btn--ghost btn--icon"
                      onClick={() =>
                        update((p) => {
                          p.seedBank.conveyor.speedConditions = p.seedBank.conveyor.speedConditions.filter(
                            (x) => x.id !== condition.id,
                          );
                        })
                      }
                    >
                      <IconTrash size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="btn btn--sm"
          onClick={() =>
            update((p) => {
              p.seedBank.conveyor.speedConditions.push(createConveyorSpeedCondition());
            })
          }
        >
          <IconPlus size={13} /> {t.common.add}
        </button>

        <div className="section-title">{t.seedbank.dropDelayConditions}</div>
        <div className="table-wrap" style={{ maxHeight: 'none', marginBottom: 8 }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>#</th>
                <th>{t.seedbank.delay}</th>
                <th>{t.seedbank.maxPackets}</th>
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {cv.dropDelayConditions.map((condition, index) => (
                <tr key={condition.id} style={{ cursor: 'default' }}>
                  <td className="num faint">{index + 1}</td>
                  <td>
                    <NumberInput
                      value={condition.delay}
                      step={0.5}
                      min={0}
                      onChange={(v) =>
                        update((p) => {
                          const row = p.seedBank.conveyor.dropDelayConditions.find((x) => x.id === condition.id);
                          if (row) row.delay = v;
                        }, `cd.delay.${condition.id}`)
                      }
                    />
                  </td>
                  <td>
                    <NumberInput
                      value={condition.maxPackets}
                      min={0}
                      onChange={(v) =>
                        update((p) => {
                          const row = p.seedBank.conveyor.dropDelayConditions.find((x) => x.id === condition.id);
                          if (row) row.maxPackets = v;
                        }, `cd.max.${condition.id}`)
                      }
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--sm btn--ghost btn--icon"
                      onClick={() =>
                        update((p) => {
                          p.seedBank.conveyor.dropDelayConditions = p.seedBank.conveyor.dropDelayConditions.filter(
                            (x) => x.id !== condition.id,
                          );
                        })
                      }
                    >
                      <IconTrash size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="btn btn--sm"
          onClick={() =>
            update((p) => {
              p.seedBank.conveyor.dropDelayConditions.push(createConveyorDropDelay());
            })
          }
        >
          <IconPlus size={13} /> {t.common.add}
        </button>

        <div className="section-title">
          {t.seedbank.conveyorPlants} ({cv.plants.length})
        </div>
        {cv.plants.length === 0 ? (
          <span className="faint small">{t.seedbank.empty}</span>
        ) : (
          <div className="table-wrap" style={{ maxHeight: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 30 }}>#</th>
                  <th style={{ minWidth: 130 }}>{t.seedbank.plant}</th>
                  <th style={{ width: 70 }} title="Level">
                    {t.seedbank.colLevel}
                  </th>
                  <th style={{ width: 70 }} title="Weight">
                    {t.seedbank.colWeight}
                  </th>
                  <th style={{ width: 70 }} title="MinCount">
                    {t.seedbank.colMin}
                  </th>
                  <th style={{ width: 70 }} title="MaxCount">
                    {t.seedbank.colMax}
                  </th>
                  <th style={{ width: 80 }} title="MinWeightFactor">
                    {t.seedbank.colMinWeight}
                  </th>
                  <th style={{ width: 80 }} title="MaxWeightFactor">
                    {t.seedbank.colMaxWeight}
                  </th>
                  <th style={{ width: 90 }} title="MaxCountCooldownSeconds">
                    {t.seedbank.colCooldown}
                  </th>
                  <th style={{ width: 80 }} title="MaxDelivered">
                    {t.seedbank.colMaxDelivered}
                  </th>
                  <th style={{ width: 60 }} title="ForceBoosted">
                    {t.seedbank.colBoosted}
                  </th>
                  <th style={{ width: 70 }} />
                </tr>
              </thead>
              <tbody>
                {cv.plants.map((plant, index) => (
                  <tr key={plant.id} style={{ cursor: 'default' }}>
                    <td className="num faint">{index + 1}</td>
                    <td className="mono">{plant.type}</td>
                    <td>
                      <NumberInput
                        value={plant.level}
                        min={-1}
                        onChange={(v) => patchConveyorPlant(plant.id, { level: v }, `cv.level.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.weight}
                        step={0.1}
                        min={0}
                        onChange={(v) => patchConveyorPlant(plant.id, { weight: v }, `cv.weight.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.minCount}
                        min={0}
                        onChange={(v) => patchConveyorPlant(plant.id, { minCount: v }, `cv.min.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxCount}
                        min={0}
                        onChange={(v) => patchConveyorPlant(plant.id, { maxCount: v }, `cv.max.${plant.id}`)}
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.minWeightFactor}
                        step={0.1}
                        min={0}
                        onChange={(v) =>
                          patchConveyorPlant(plant.id, { minWeightFactor: v }, `cv.minwf.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxWeightFactor}
                        step={0.1}
                        min={0}
                        onChange={(v) =>
                          patchConveyorPlant(plant.id, { maxWeightFactor: v }, `cv.maxwf.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxCountCooldownSeconds}
                        step={0.5}
                        min={0}
                        onChange={(v) =>
                          patchConveyorPlant(plant.id, { maxCountCooldownSeconds: v }, `cv.cd.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <NumberInput
                        value={plant.maxDelivered}
                        min={0}
                        onChange={(v) =>
                          patchConveyorPlant(plant.id, { maxDelivered: v }, `cv.md.${plant.id}`)
                        }
                      />
                    </td>
                    <td>
                      <Toggle
                        checked={plant.forceBoosted}
                        onChange={(v) => patchConveyorPlant(plant.id, { forceBoosted: v })}
                      />
                    </td>
                    <td>
                      <div className="row row--tight" style={{ gap: 2 }}>
                        <button
                          type="button"
                          className="btn btn--sm btn--ghost btn--icon"
                          title={t.common.duplicate}
                          onClick={() => duplicatePlant(plant)}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm btn--ghost btn--icon"
                          title={t.common.remove}
                          onClick={() =>
                            update((p) => {
                              p.seedBank.conveyor.plants = p.seedBank.conveyor.plants.filter(
                                (x) => x.id !== plant.id,
                              );
                            })
                          }
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="faint small" style={{ marginBottom: 0, marginTop: 8 }}>
          {t.seedbank.conveyorHint}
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
