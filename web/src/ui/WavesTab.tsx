import { useMemo, useState } from 'react';
import {
  Card,
  Field,
  NumberInput,
  Toggle,
  Badge,
  IconPlus,
  IconTrash,
  IconCopy,
  IconFlag,
  IconDice,
} from './primitives';
import { ZombiePicker } from './pickers';
import { GridItemPicker } from './GridItemPicker';
import { JsonBlock } from './JsonBlock';
import { useEditor } from '../core/store';
import { waveCost } from '../core/export';
import { reference } from '../core/reference';
import { allConditions, conditionName, gridItemLabel } from '../core/libraries';
import { WAVE_EVENT_TEMPLATES, createWaveEvent, waveEventTemplate } from '../core/waveEvents';
import { createSpawn, createWave, uid } from '../core/defaults';
import type { Dict } from '../i18n';
import type { Row, Wave } from '../core/types';

const ROW_OPTIONS: (Row | null)[] = [null, 0, 1, 2, 3, 4];

export function WavesTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [gridPickerFor, setGridPickerFor] = useState<number | null>(null);
  const [eventTemplate, setEventTemplate] = useState(WAVE_EVENT_TEMPLATES[0].kind);
  const [openEvent, setOpenEvent] = useState<string | null>(null);
  const { waveList } = project;
  const conditions = useMemo(() => allConditions(), []);

  const totals = useMemo(() => {
    let zombies = 0;
    let cost = 0;
    for (const w of waveList) {
      zombies += w.zombies.length;
      cost += waveCost(w);
    }
    return { zombies, cost: Math.round(cost * 100) / 100 };
  }, [waveList]);

  const budget = project.waves.budget;
  const budgetTotal = budget.startingPoints + budget.incrementPerWave * Math.max(0, waveList.length - 1);
  const overBudget = budgetTotal > 0 && totals.cost > budgetTotal;

  const mutateWave = (index: number, recipe: (w: Wave) => void, coalesce?: string) =>
    update((p) => {
      const w = p.waveList[index];
      if (w) recipe(w);
    }, coalesce);

  const addWave = (count = 1) =>
    update((p) => {
      for (let i = 0; i < count; i += 1) p.waveList.push(createWave(p.waveList.length));
      if (p.escalation.enabled) p.escalation.flagCount = p.waveList.filter((w) => w.flag).length;
    });

  const removeWave = (index: number) =>
    update((p) => {
      p.waveList.splice(index, 1);
    });

  const duplicateWave = (index: number) =>
    update((p) => {
      const clone = structuredClone(p.waveList[index]);
      clone.id = createWave(0).id;
      clone.zombies = clone.zombies.map((z) => ({ ...createSpawn(z.type), row: z.row }));
      clone.events = clone.events.map((event) => ({ ...event, id: uid('ev') }));
      p.waveList.splice(index + 1, 0, clone);
    });

  const reflagAll = () =>
    update((p) => {
      const interval = Math.max(1, p.waves.flagWaveInterval);
      p.waveList.forEach((w, i) => {
        w.flag = (i + 1) % interval === 0;
        if (w.flag && w.plantfood === 0) w.plantfood = 1;
      });
      p.escalation.flagCount = p.waveList.filter((w) => w.flag).length;
    });

  const randomiseAllRows = () =>
    update((p) => {
      for (const w of p.waveList) {
        w.randomiseRows = true;
        for (const z of w.zombies) z.row = null;
      }
    });

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.waves.title}</h1>
          <p className="page__sub">{t.waves.subtitle}</p>
        </div>
        <div className="page__actions">
          <button type="button" className="btn" onClick={reflagAll} title={t.waves.flagInterval}>
            <IconFlag size={15} /> {t.waves.flag}
          </button>
          <button type="button" className="btn" onClick={randomiseAllRows} title={t.waves.randomiseRows}>
            <IconDice size={15} /> {t.waves.randomiseRows}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => addWave(1)}>
            <IconPlus size={15} /> {t.waves.addWave}
          </button>
          <button type="button" className="btn" onClick={() => addWave(5)}>
            +5
          </button>
        </div>
      </div>

      <Card
        title={t.waves.settings}
        actions={
          <>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => duplicateWave(waveList.length - 1)}
              disabled={waveList.length === 0}
            >
              <IconCopy size={14} /> {t.waves.duplicateLast}
            </button>
            <button
              type="button"
              className="btn btn--sm btn--danger"
              onClick={() =>
                update((p) => {
                  p.waveList = [];
                })
              }
              disabled={waveList.length === 0}
            >
              <IconTrash size={14} /> {t.waves.clearAll}
            </button>
          </>
        }
      >
        <div className="grid grid--4">
          <Field label={t.waves.flagInterval}>
            <NumberInput
              value={project.waves.flagWaveInterval}
              min={1}
              onChange={(v) =>
                update((p) => {
                  p.waves.flagWaveInterval = v ?? 1;
                }, 'waves.flagInterval')
              }
            />
          </Field>
          <Field label={t.waves.firstWaveDelay} hint="ZombieCountdownFirstWaveSecs">
            <NumberInput
              value={project.waves.zombieCountdownFirstWaveSecs}
              step={0.5}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.waves.zombieCountdownFirstWaveSecs = v ?? 0;
                }, 'waves.firstDelay')
              }
            />
          </Field>
          <Field label={t.waves.minHp}>
            <NumberInput
              value={project.waves.minNextWaveHealthPercentage}
              step={0.05}
              min={0}
              max={1}
              onChange={(v) =>
                update((p) => {
                  p.waves.minNextWaveHealthPercentage = v ?? 0.5;
                }, 'waves.minHp')
              }
            />
          </Field>
          <Field label={t.waves.maxHp}>
            <NumberInput
              value={project.waves.maxNextWaveHealthPercentage}
              step={0.05}
              min={0}
              max={1}
              onChange={(v) =>
                update((p) => {
                  p.waves.maxNextWaveHealthPercentage = v ?? 1;
                }, 'waves.maxHp')
              }
            />
          </Field>
          <Field label={t.common.total}>
            <div className="row row--tight" style={{ minHeight: 36 }}>
              <Badge tone="accent">{totals.cost} pts</Badge>
              <Badge tone="muted">{totals.zombies} zombies</Badge>
            </div>
          </Field>
        </div>

        <div className="divider" />

        <div className="grid grid--3">
          <Field label={t.waves.suppressFlagZombie}>
            <Toggle
              checked={project.waves.suppressFlagZombie}
              onChange={(v) =>
                update((p) => {
                  p.waves.suppressFlagZombie = v;
                })
              }
              label={project.waves.suppressFlagZombie ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.waves.alwaysRandomized}>
            <Toggle
              checked={project.waves.wavesAlwaysRandomized}
              onChange={(v) =>
                update((p) => {
                  p.waves.wavesAlwaysRandomized = v;
                })
              }
              label={project.waves.wavesAlwaysRandomized ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.waves.escalation}>
            <Toggle
              checked={project.escalation.enabled}
              onChange={(v) =>
                update((p) => {
                  p.escalation.enabled = v;
                })
              }
              label={project.escalation.enabled ? 'Escalation' : t.common.none}
            />
          </Field>
        </div>

        <div className="divider" />
        <div className="grid grid--3">
          <Field label={t.waves.autoWavePoints} hint="WaveSpendingPoints">
            <NumberInput
              value={project.waves.waveSpendingPoints}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.waves.waveSpendingPoints = v ?? 0;
                }, 'waves.autoPoints')
              }
            />
          </Field>
          <Field label={t.waves.autoWaveIncrement} hint="WaveSpendingPointIncrement">
            <NumberInput
              value={project.waves.waveSpendingPointIncrement}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.waves.waveSpendingPointIncrement = v ?? 0;
                }, 'waves.autoInc')
              }
            />
          </Field>
        </div>

        <div className="divider" />
        <div className="grid grid--3">
          <Field label={t.waves.budgetStart}>
            <NumberInput
              value={budget.startingPoints}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.waves.budget.startingPoints = v ?? 0;
                }, 'budget.start')
              }
            />
          </Field>
          <Field label={t.waves.budgetIncrement}>
            <NumberInput
              value={budget.incrementPerWave}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.waves.budget.incrementPerWave = v ?? 0;
                }, 'budget.inc')
              }
            />
          </Field>
          <Field label={t.waves.budget}>
            <div className="row row--tight" style={{ minHeight: 36 }}>
              <div className="meter">
                <div
                  className={overBudget ? 'meter__fill meter__fill--over' : 'meter__fill'}
                  style={{ width: `${budgetTotal > 0 ? Math.min(100, (totals.cost / budgetTotal) * 100) : 0}%` }}
                />
              </div>
              <span className="small faint nowrap">
                {totals.cost} / {budgetTotal || '∞'}
              </span>
            </div>
          </Field>
        </div>
      </Card>

      <div style={{ height: 16 }} />

      <div className="wave-list">
        {waveList.map((wave, index) => {
          const cost = waveCost(wave);
          return (
            <article className={`wave${wave.flag ? ' wave--flag' : ''}`} key={wave.id}>
              <header className="wave__head">
                <span className="wave__index">
                  #{index + 1} <small>/ {waveList.length}</small>
                </span>
                {wave.flag ? (
                  <span className="badge badge--warning">
                    <IconFlag size={12} /> {t.waves.flag}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    title={t.waves.flagInterval}
                    onClick={() =>
                      update((p) => {
                        p.waves.flagWaveInterval = index + 1;
                        p.waveList.forEach((w, i) => {
                          w.flag = (i + 1) % (index + 1) === 0;
                        });
                        p.escalation.flagCount = p.waveList.filter((w) => w.flag).length;
                      })
                    }
                  >
                    <IconFlag size={13} />
                  </button>
                )}
                <label className="pf-field" title={t.waves.plantfood}>
                  <span className="faint small">PF</span>
                  <input
                    type="number"
                    className="input input--number pf-field__input"
                    min={0}
                    value={wave.plantfood}
                    onChange={(e) => mutateWave(index, (w) => { w.plantfood = Number(e.target.value) || 0; })}
                  />
                </label>
                <div className="wave__meta">
                  <Badge tone={wave.zombies.length ? 'muted' : 'warning'}>
                    {wave.zombies.length} {t.overview.zombies}
                  </Badge>
                  {wave.events.length > 0 && <Badge tone="info">{wave.events.length} 事件</Badge>}
                  <Badge tone="accent">{cost} pts</Badge>
                  <button type="button" className="btn btn--sm btn--ghost btn--icon" onClick={() => duplicateWave(index)} title={t.common.duplicate}>
                    <IconCopy size={14} />
                  </button>
                  <button type="button" className="btn btn--sm btn--ghost btn--icon" onClick={() => removeWave(index)} title={t.common.remove}>
                    <IconTrash size={14} />
                  </button>
                </div>
              </header>

              <div className="wave__body">
                <div className="wave__zombies">
                  {wave.zombies.length === 0 && <div className="wave__empty">{t.waves.noZombies}</div>}
                  {wave.zombies.map((spawn) => {
                    const known = reference.zombies.find((z) => z.code === spawn.type);
                    return (
                      <div className="zrow" key={spawn.id}>
                        <button
                          type="button"
                          className="picker-item"
                          style={{ border: '1px solid var(--line)', background: 'var(--bg-input)' }}
                          onClick={() => setPickerFor(index)}
                          title={t.waves.pickZombie}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {known?.name ?? spawn.type}
                          </span>
                          <span className="picker-item__code">{spawn.type}</span>
                        </button>
                        <select
                          className="select"
                          value={spawn.row === null ? 'any' : String(spawn.row)}
                          onChange={(e) =>
                            mutateWave(index, (w) => {
                              const z = w.zombies.find((x) => x.id === spawn.id);
                              if (z) z.row = e.target.value === 'any' ? null : (Number(e.target.value) as Row);
                            })
                          }
                        >
                          {ROW_OPTIONS.map((r) => (
                            <option key={r ?? 'any'} value={r === null ? 'any' : String(r)}>
                              {r === null ? t.waves.anyRow : t.waves.rowLabel.replace('{n}', String(r + 1))}
                            </option>
                          ))}
                        </select>
                        <span className={`zrow__cost${known ? ' known' : ''}`}>{known?.cost ?? '?'}</span>
                        <button
                          type="button"
                          className="btn btn--sm btn--ghost btn--icon"
                          onClick={() =>
                            mutateWave(index, (w) => {
                              w.zombies = w.zombies.filter((z) => z.id !== spawn.id);
                            })
                          }
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="wave__foot">
                  <button type="button" className="btn btn--sm" onClick={() => setPickerFor(index)}>
                    <IconPlus size={14} /> {t.waves.addZombie}
                  </button>
                  <label className="toggle small" style={{ marginLeft: 6 }}>
                    <input
                      type="checkbox"
                      checked={wave.randomiseRows}
                      onChange={(e) => mutateWave(index, (w) => { w.randomiseRows = e.target.checked; })}
                    />
                    <span className="toggle__track" />
                    {t.waves.randomiseRows}
                  </label>
                  <label className="toggle small" style={{ marginLeft: 6 }}>
                    <input
                      type="checkbox"
                      checked={wave.gravestones.enabled}
                      onChange={(e) => mutateWave(index, (w) => { w.gravestones.enabled = e.target.checked; })}
                    />
                    <span className="toggle__track" />
                    {t.waves.gravestones}
                  </label>
                  {wave.gravestones.enabled && (
                    <span className="row row--tight">
                      <input
                        type="number"
                        className="input input--number"
                        style={{ width: 64 }}
                        value={wave.gravestones.count}
                        min={0}
                        onChange={(e) => mutateWave(index, (w) => { w.gravestones.count = Number(e.target.value) || 0; }, `grave.count.${index}`)}
                        title={t.waves.graveCount}
                      />
                      <input
                        type="number"
                        className="input input--number"
                        style={{ width: 56 }}
                        value={wave.gravestones.columnStart}
                        min={0}
                        onChange={(e) => mutateWave(index, (w) => { w.gravestones.columnStart = Number(e.target.value) || 0; }, `grave.cs.${index}`)}
                        title={t.waves.graveCols}
                      />
                      <span className="faint">–</span>
                      <input
                        type="number"
                        className="input input--number"
                        style={{ width: 56 }}
                        value={wave.gravestones.columnEnd}
                        min={0}
                        onChange={(e) => mutateWave(index, (w) => { w.gravestones.columnEnd = Number(e.target.value) || 0; }, `grave.ce.${index}`)}
                        title={t.waves.graveCols}
                      />
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => setGridPickerFor(index)}
                        title={t.waves.gravestoneType}
                      >
                        {gridItemLabel(wave.gravestones.itemType)}
                      </button>
                    </span>
                  )}
                  <input
                    className="input input--mono"
                    style={{ width: 150 }}
                    placeholder={t.waves.dynamicPlantfood}
                    title={t.waves.dynamicPlantfood}
                    value={wave.dynamicPlantfood.join(', ')}
                    onChange={(e) =>
                      mutateWave(
                        index,
                        (w) => {
                          w.dynamicPlantfood = e.target.value
                            .split(',')
                            .map((x) => Number(x.trim()))
                            .filter((n) => Number.isFinite(n));
                        },
                        `wave.dpf.${index}`,
                      )
                    }
                  />
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 120 }}
                    placeholder={t.waves.comment}
                    value={wave.comment}
                    onChange={(e) => mutateWave(index, (w) => { w.comment = e.target.value; }, `wave.comment.${index}`)}
                  />
                </div>

                {/* Forced condition / notification events */}
                <div className="wave__foot" style={{ marginTop: 6 }}>
                  <input
                    className="input input--mono"
                    style={{ width: 170 }}
                    list="condition-codes"
                    placeholder={t.waves.forcedCondition}
                    title={t.waves.forcedCondition}
                    value={wave.forcedCondition}
                    onChange={(e) =>
                      mutateWave(index, (w) => { w.forcedCondition = e.target.value.trim(); }, `wave.forced.${index}`)
                    }
                  />
                  <input
                    className="input input--mono"
                    style={{ flex: 1, minWidth: 140 }}
                    placeholder={t.waves.notificationEvents}
                    title={t.waves.notificationEvents}
                    value={wave.notificationEvents.join(', ')}
                    onChange={(e) =>
                      mutateWave(
                        index,
                        (w) => {
                          w.notificationEvents = e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean);
                        },
                        `wave.notif.${index}`,
                      )
                    }
                  />
                  {wave.forcedCondition && conditionName(wave.forcedCondition) && (
                    <Badge tone="info">{conditionName(wave.forcedCondition)}</Badge>
                  )}
                </div>

                {/* Wave events */}
                <div className="wave__events" style={{ marginTop: 10 }}>
                  <div className="row row--tight" style={{ marginBottom: 6 }}>
                    <strong className="small">{t.waves.events}</strong>
                    <Badge tone={wave.events.length ? 'info' : 'muted'}>{wave.events.length}</Badge>
                    <span style={{ flex: 1 }} />
                    <select
                      className="select"
                      style={{ width: 220 }}
                      value={eventTemplate}
                      onChange={(e) => setEventTemplate(e.target.value)}
                    >
                      {WAVE_EVENT_TEMPLATES.map((tpl) => (
                        <option key={tpl.kind} value={tpl.kind}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => {
                        const event = createWaveEvent(eventTemplate);
                        update((p) => {
                          p.waveList[index]?.events.push(event);
                        });
                        setOpenEvent(event.id);
                      }}
                    >
                      <IconPlus size={14} /> {t.waves.addEvent}
                    </button>
                  </div>
                  {wave.events.length === 0 && <span className="faint small">{t.waves.noEvents}</span>}
                  {wave.events.map((event, ordinal) => {
                    const template = waveEventTemplate(event.kind);
                    const expanded = openEvent === event.id;
                    return (
                      <div key={event.id} style={{ marginBottom: 6 }}>
                        <div
                          className="row"
                          style={{
                            gap: 8,
                            padding: '6px 10px',
                            border: '1px solid var(--line)',
                            borderRadius: 8,
                            background: 'var(--bg-card-2)',
                          }}
                        >
                          <Badge tone="accent">{event.kind}</Badge>
                          <span className="small">{template?.label ?? event.objclass}</span>
                          {template?.hint && <span className="faint small">{template.hint}</span>}
                          <span style={{ flex: 1 }} />
                          <button
                            type="button"
                            className="btn btn--sm btn--ghost"
                            onClick={() => setOpenEvent(expanded ? null : event.id)}
                          >
                            {expanded ? t.common.close : '编辑'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--sm btn--ghost btn--icon"
                            onClick={() =>
                              update((p) => {
                                const w = p.waveList[index];
                                if (w) w.events.splice(ordinal, 1);
                              })
                            }
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                        {expanded && (
                          <div style={{ marginTop: 6 }}>
                            <JsonBlock
                              t={t}
                              value={event.objdata}
                              height={140}
                              label={`${event.objclass} · #${ordinal}`}
                              onChange={(next) =>
                                update((p) => {
                                  const w = p.waveList[index];
                                  if (w?.events[ordinal]) w.events[ordinal].objdata = next;
                                })
                              }
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {waveList.length === 0 && (
        <Card>
          <p className="dim" style={{ margin: 0 }}>
            {t.waves.noZombies}
          </p>
        </Card>
      )}

      <datalist id="condition-codes">
        {conditions.map((c) => (
          <option key={c.code} value={c.code} label={c.name} />
        ))}
      </datalist>

      {pickerFor !== null && (
        <ZombiePicker
          t={t}
          title={`${t.waves.wave.replace('{n}', String(pickerFor + 1))} · ${t.waves.addZombie}`}
          onClose={() => setPickerFor(null)}
          onPick={(code) => {
            const index = pickerFor;
            update((p) => {
              p.waveList[index]?.zombies.push(createSpawn(code));
            });
            setPickerFor(null);
          }}
        />
      )}

      {gridPickerFor !== null && (
        <GridItemPicker
          t={t}
          gravestonesOnly
          title={t.waves.gravestoneType}
          selected={waveList[gridPickerFor]?.gravestones.itemType}
          onClose={() => setGridPickerFor(null)}
          onPick={(code) => {
            const index = gridPickerFor;
            update((p) => {
              const w = p.waveList[index];
              if (w) w.gravestones.itemType = code;
            });
            setGridPickerFor(null);
          }}
        />
      )}
    </div>
  );
}
