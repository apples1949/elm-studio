import { useState } from 'react';
import {
  Card,
  Field,
  TextInput,
  NumberInput,
  Toggle,
  Badge,
  IconPlus,
  IconTrash,
  IconDownload,
  useToast,
} from './primitives';
import { useEditor } from '../core/store';
import { encodeRton } from '../core/rton';
import { saveBytes } from '../core/platform';
import type { Dict } from '../i18n';
import type { Json } from '../core/types';
import { CHALLENGE_TEMPLATES, challengeGroups } from '../core/challenges';

function summarize(value: Json): { title: string; detail: string } {
  const objclass = typeof value.objclass === 'string' ? value.objclass : '?';
  const aliases = Array.isArray(value.aliases) ? value.aliases.join(', ') : '';
  return { title: objclass, detail: aliases };
}

/** Textarea that only commits valid JSON, keeping the raw text while editing. */
function JsonBlock({
  value,
  onChange,
  t,
  label,
  onRemove,
  height = 160,
}: {
  value: Json;
  onChange: (next: Json) => void;
  t: Dict;
  label?: string;
  onRemove?: () => void;
  height?: number;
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

export function AdvancedTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const toast = useToast();
  const [template, setTemplate] = useState(CHALLENGE_TEMPLATES[0]?.id ?? 'sunused');
  const [moduleDraft, setModuleDraft] = useState('');

  const objectives = project.objectives;
  const extras = project.extraObjects;

  const exportRton = async () => {
    // The RTON writer mirrors the level JSON currently shown in the export tab.
    const { exportJson } = await import('../core/export');
    const payload = JSON.parse(exportJson(project, false)) as unknown;
    const bytes = encodeRton(payload);
    const name = `${(project.level.name || 'level').replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')}.rton`;
    const result = await saveBytes(name, bytes);
    toast(
      result.ok ? `${t.advanced.exported}: ${result.path ?? name} (${bytes.length} B)` : t.common.importFailed,
      result.ok ? 'ok' : 'err',
    );
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.advanced.title}</h1>
          <p className="page__sub">{t.advanced.subtitle}</p>
        </div>
      </div>

      <Card
        title={`${t.advanced.objectives} · ${t.advanced.challengeCount.replace('{n}', String(objectives.challenges.length))}`}
        actions={
          <button type="button" className="btn btn--sm" onClick={exportRton}>
            <IconDownload size={14} /> {t.advanced.exportRton}
          </button>
        }
      >
        <div className="grid grid--2" style={{ marginBottom: 12 }}>
          <Field label={t.advanced.enabled}>
            <Toggle
              checked={objectives.enabled}
              onChange={(v) =>
                update((p) => {
                  p.objectives.enabled = v;
                })
              }
              label={objectives.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.advanced.alwaysAvailable}>
            <Toggle
              checked={objectives.challengesAlwaysAvailable}
              onChange={(v) =>
                update((p) => {
                  p.objectives.challengesAlwaysAvailable = v;
                })
              }
              label={objectives.challengesAlwaysAvailable ? t.common.yes : t.common.no}
            />
          </Field>
        </div>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.advanced.objectivesHint}
        </p>

        {objectives.challenges.length === 0 && <p className="dim small">{t.advanced.noChallenges}</p>}

        {objectives.challenges.map((challenge, index) =>
          typeof challenge === 'string' ? (
            <div
              key={`${challenge}-${index}`}
              className="card"
              style={{ background: 'var(--bg-card-2)', marginBottom: 10, padding: '10px 12px' }}
            >
              <div className="row" style={{ gap: 10 }}>
                <Badge tone="info">RTID</Badge>
                <span className="mono small">{challenge}</span>
                <span style={{ flex: 1 }} />
                <button
                  type="button"
                  className="btn btn--sm btn--ghost btn--icon"
                  onClick={() =>
                    update((p) => {
                      p.objectives.challenges.splice(index, 1);
                    })
                  }
                >
                  <IconTrash size={14} />
                </button>
              </div>
            </div>
          ) : (
            <JsonBlock
              key={index}
              t={t}
              value={challenge}
              label={`#${index + 1}`}
              onChange={(next) =>
                update((p) => {
                  p.objectives.challenges[index] = next;
                })
              }
              onRemove={() =>
                update((p) => {
                  p.objectives.challenges.splice(index, 1);
                })
              }
            />
          ),
        )}

        <div className="btn-row" style={{ marginTop: 10 }}>
          <select className="select" style={{ width: 300 }} value={template} onChange={(e) => setTemplate(e.target.value)}>
            {challengeGroups().map((group) => (
              <optgroup key={group.group} label={group.group}>
                {group.items.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() =>
              update((p) => {
                const tpl = CHALLENGE_TEMPLATES.find((x) => x.id === template) ?? CHALLENGE_TEMPLATES[0];
                p.objectives.challenges.push(tpl.make());
                p.objectives.enabled = true;
                if (tpl.id === 'score') p.level.scoring.enabled = true;
              })
            }
          >
            <IconPlus size={14} /> {t.advanced.template}
          </button>
        </div>
      </Card>

      <Card
        title={`${t.advanced.preserved} · ${t.advanced.objectCount.replace('{n}', String(extras.length))}`}
        actions={
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              update((p) => {
                p.extraObjects.push({ objclass: 'CustomModuleProperties', aliases: [], objdata: {} });
              })
            }
          >
            <IconPlus size={14} /> {t.advanced.addObject}
          </button>
        }
      >
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.advanced.preservedHint}
        </p>
        {extras.length === 0 && <p className="dim small">{t.advanced.preservedEmpty}</p>}
        {extras.map((obj, index) => (
          <JsonBlock
            key={index}
            t={t}
            value={obj}
            label={`#${index + 1}`}
            height={120}
            onChange={(next) =>
              update((p) => {
                p.extraObjects[index] = next;
              })
            }
            onRemove={() =>
              update((p) => {
                p.extraObjects.splice(index, 1);
              })
            }
          />
        ))}
      </Card>

      <Card title={t.advanced.extraModules}>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.advanced.extraModulesHint}
        </p>
        <div className="chips" style={{ marginBottom: 10 }}>
          {project.level.extraModules.length === 0 && <span className="faint small">—</span>}
          {project.level.extraModules.map((mod) => (
            <span className="chip" key={mod}>
              {mod}
              <button
                type="button"
                className="chip__x"
                onClick={() =>
                  update((p) => {
                    p.level.extraModules = p.level.extraModules.filter((x) => x !== mod);
                  })
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="btn-row">
          <TextInput
            mono
            value={moduleDraft}
            placeholder="RTID(Vasebreaker@CurrentLevel)"
            onChange={setModuleDraft}
          />
          <button
            type="button"
            className="btn btn--sm"
            disabled={!moduleDraft.trim()}
            onClick={() =>
              update((p) => {
                const value = moduleDraft.trim();
                if (value && !p.level.extraModules.includes(value)) p.level.extraModules.push(value);
              })
            }
          >
            <IconPlus size={14} /> {t.advanced.addModule}
          </button>
        </div>
      </Card>

      <Card
        title={`${t.advanced.dynamicZombies} · ${project.escalation.dynamicZombies.length}`}
        actions={
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              update((p) => {
                p.escalation.dynamicZombies.push({
                  PointIncrementPerWave: 20,
                  StartingPoints: 100,
                  StartingWave: 5,
                  ZombiePool: ['RTID(tutorial@ZombieTypes)'],
                });
              })
            }
          >
            <IconPlus size={14} /> {t.common.add}
          </button>
        }
      >
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.advanced.dynamicZombiesHint}
        </p>
        {project.escalation.dynamicZombies.length === 0 && <p className="dim small">—</p>}
        {project.escalation.dynamicZombies.map((entry, index) => (
          <JsonBlock
            key={index}
            t={t}
            value={entry}
            label={`#${index + 1}`}
            height={120}
            onChange={(next) =>
              update((p) => {
                p.escalation.dynamicZombies[index] = next;
              })
            }
            onRemove={() =>
              update((p) => {
                p.escalation.dynamicZombies.splice(index, 1);
              })
            }
          />
        ))}
      </Card>

      <Card title={t.advanced.scoring}>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.advanced.scoringHint}
        </p>
        <div className="grid grid--4">
          <Field label={t.advanced.enabled}>
            <Toggle
              checked={project.level.scoring.enabled}
              onChange={(v) =>
                update((p) => {
                  p.level.scoring.enabled = v;
                })
              }
              label={project.level.scoring.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.advanced.scoringRules} hint="ScoringRulesType">
            <TextInput
              mono
              value={project.level.scoring.scoringRulesType}
              onChange={(v) =>
                update((p) => {
                  p.level.scoring.scoringRulesType = v;
                }, 'scoring.rules')
              }
            />
          </Field>
          <Field label={t.advanced.plantBonus}>
            <NumberInput
              value={project.level.scoring.plantBonusMultiplier}
              step={0.05}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.level.scoring.plantBonusMultiplier = v ?? 0;
                }, 'scoring.bonus')
              }
            />
          </Field>
          <Field label={t.advanced.scoringPlantfood}>
            <NumberInput
              value={project.level.scoring.startingPlantfood}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.level.scoring.startingPlantfood = v ?? 0;
                }, 'scoring.pf')
              }
            />
          </Field>
        </div>
      </Card>

      <Card title={t.advanced.rton}>
        <p className="dim small" style={{ margin: 0 }}>
          {t.advanced.rtonHint}
        </p>
        <div className="btn-row" style={{ marginTop: 12 }}>
          <button type="button" className="btn" onClick={exportRton}>
            <IconDownload size={14} /> {t.advanced.exportRton}
          </button>
        </div>
      </Card>
    </div>
  );
}
