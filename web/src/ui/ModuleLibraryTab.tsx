import { useMemo, useState } from 'react';
import {
  Card,
  Field,
  TextInput,
  Badge,
  IconPlus,
  IconSearch,
  IconTrash,
  useToast,
} from './primitives';
import { ParamForm } from './ParamForm';
import { useEditor } from '../core/store';
import { WAVE_EVENT_TEMPLATES, createWaveEvent } from '../core/waveEvents';
import { moduleLabel } from '../core/fieldLabels';
import {
  MODULE_GROUPS,
  filterModules,
  instantiateModule,
  modeRegistrations,
  modulesByGroup,
} from '../core/moduleLibrary';
import type { ModuleEntry } from '../core/moduleLibrary';
import type { Dict } from '../i18n';

export function ModuleLibraryTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [waveChoice, setWaveChoice] = useState<Record<string, number>>({});

  const groups = useMemo(() => modulesByGroup(), []);
  const list = useMemo(() => filterModules(query, group || undefined), [query, group]);
  const registered = useMemo(() => new Set(project.level.extraModules), [project.level.extraModules]);

  const addSetting = (entry: ModuleEntry) => {
    update((p) => {
      p.extraObjects.push(instantiateModule(entry));
    });
    toast(`${t.modules.addSetting}: ${entry.nameZh}`, 'ok');
  };

  const registerMode = (entry: ModuleEntry) => {
    const rtids = modeRegistrations(entry);
    update((p) => {
      for (const rtid of rtids) {
        if (!p.level.extraModules.includes(rtid)) p.level.extraModules.push(rtid);
      }
    });
    toast(`${t.modules.register}: ${entry.nameZh}`, 'ok');
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.modules.title}</h1>
          <p className="page__sub">{t.modules.subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone="muted">
            {t.modules.source}: {MODULE_GROUPS.length} 组 / {list.length} 项
          </Badge>
        </div>
      </div>

      <Card>
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--text-faint)' }}>
              <IconSearch size={15} />
            </span>
            <input
              className="input"
              style={{ paddingLeft: 32 }}
              placeholder={t.modules.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="select" style={{ width: 200 }} value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t.modules.allGroups}</option>
            {MODULE_GROUPS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.modules.hintModes} {t.modules.hintSettings}
        </p>
      </Card>

      {(group ? groups.filter((g) => g.group === group) : groups).map(({ group: groupName, items }) => {
        const visible = items.filter((item) => list.includes(item));
        if (visible.length === 0) return null;
        return (
          <Card key={groupName} title={`${groupName} · ${visible.length}`}>
            <div className="stack" style={{ gap: 8 }}>
              {visible.map((entry) => {
                const expanded = openId === entry.id;
                const registrations = modeRegistrations(entry);
                const isRegistered =
                  entry.kind === 'mode' && registrations.every((rtid) => registered.has(rtid));
                return (
                  <div
                    key={entry.id}
                    style={{
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                      background: 'var(--bg-card-2)',
                      overflow: 'hidden',
                    }}
                  >
                    <div className="row" style={{ padding: '8px 12px', gap: 8 }}>
                      <Badge tone={entry.kind === 'mode' ? 'info' : 'accent'}>
                        {entry.kind === 'mode' ? t.modules.mode : t.modules.setting}
                      </Badge>
                      <strong className="small">{entry.nameZh}</strong>
                      <span className="mono faint small">
                        {entry.objclass ?? entry.aliases.join(', ')}
                      </span>
                      <span style={{ flex: 1 }} />
                      {entry.fields.length > 0 && (
                        <span className="faint small">{t.modules.fields.replace('{n}', String(entry.fields.length))}</span>
                      )}
                      {entry.kind === 'mode' ? (
                        <button
                          type="button"
                          className={isRegistered ? 'btn btn--sm btn--ghost' : 'btn btn--sm'}
                          disabled={isRegistered}
                          onClick={() => registerMode(entry)}
                        >
                          {isRegistered ? t.modules.registered : t.modules.register}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn--sm"
                            onClick={() => setOpenId(expanded ? null : entry.id)}
                          >
                            {expanded ? t.common.close : t.advanced.formView}
                          </button>
                          <button type="button" className="btn btn--sm btn--primary" onClick={() => addSetting(entry)}>
                            <IconPlus size={13} /> {t.modules.addSetting}
                          </button>
                        </>
                      )}
                    </div>
                    {expanded && entry.kind === 'setting' && (
                      <div style={{ padding: '0 12px 12px' }}>
                        <ParamForm t={t} value={entry.objdata ?? {}} onChange={() => undefined} />
                        <p className="faint small" style={{ marginBottom: 0 }}>
                          模板预览 · 点击「{t.modules.addSetting}」后可在下方已加入模块里编辑
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}

      {list.length === 0 && (
        <Card>
          <p className="dim" style={{ margin: 0 }}>
            {t.modules.noResult}
          </p>
        </Card>
      )}

      <Card title={`${t.modules.events} · ${WAVE_EVENT_TEMPLATES.length}`}>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.modules.eventsHint}
        </p>
        <div className="stack" style={{ gap: 8 }}>
          {WAVE_EVENT_TEMPLATES.map((template) => {
            const fields = Object.keys(template.defaultData());
            return (
              <div
                key={template.kind}
                className="row"
                style={{
                  gap: 8,
                  padding: '8px 12px',
                  border: '1px solid var(--line)',
                  borderRadius: 10,
                  background: 'var(--bg-card-2)',
                }}
              >
                <Badge tone="info">{template.kind}</Badge>
                <strong className="small">{template.label}</strong>
                <span className="faint small">{template.hint}</span>
                <span style={{ flex: 1 }} />
                <span className="faint small">{t.modules.fields.replace('{n}', String(fields.length))}</span>
                <select
                  className="select"
                  style={{ width: 110 }}
                  value={waveChoice[template.kind] ?? 0}
                  onChange={(e) =>
                    setWaveChoice((prev) => ({ ...prev, [template.kind]: Number(e.target.value) }))
                  }
                >
                  {project.waveList.map((wave, index) => (
                    <option key={wave.id} value={index}>
                      #{index + 1}
                      {wave.flag ? ' 🚩' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={project.waveList.length === 0}
                  onClick={() => {
                    const index = waveChoice[template.kind] ?? 0;
                    const event = createWaveEvent(template.kind);
                    update((p) => {
                      p.waveList[index]?.events.push(event);
                    });
                    toast(`${t.waves.addEvent}: ${template.label} → #${index + 1}`, 'ok');
                  }}
                >
                  <IconPlus size={13} /> {t.waves.addEvent}
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={`${t.modules.added} · ${project.extraObjects.length}`}>
        {project.extraObjects.length === 0 && <p className="faint small">{t.modules.addedEmpty}</p>}
        <div className="stack" style={{ gap: 10 }}>
          {project.extraObjects.map((obj, index) => {
            const aliases = Array.isArray(obj.aliases) ? (obj.aliases as string[]) : [];
            const objclass = typeof obj.objclass === 'string' ? obj.objclass : '';
            const objdata =
              obj.objdata && typeof obj.objdata === 'object' && !Array.isArray(obj.objdata)
                ? (obj.objdata as Record<string, unknown>)
                : {};
            return (
              <div key={index} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 10 }}>
                <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                  <Badge tone="muted">{objclass || 'object'}</Badge>
                  {aliases.length > 0 && <span className="mono faint small">{aliases.join(', ')}</span>}
                  <span style={{ flex: 1 }} />
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost btn--icon"
                    onClick={() =>
                      update((p) => {
                        p.extraObjects.splice(index, 1);
                      })
                    }
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
                <ParamForm
                  t={t}
                  value={objdata}
                  onChange={(next) =>
                    update((p) => {
                      p.extraObjects[index].objdata = next;
                    })
                  }
                />
              </div>
            );
          })}
        </div>
        <div className="divider" />
        <Field label={t.advanced.extraModules}>
          <div className="chips">
            {project.level.extraModules.length === 0 && <span className="faint small">—</span>}
            {project.level.extraModules.map((mod) => (
              <span className="chip" key={mod} title={mod}>
                {moduleLabel(mod)}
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
        </Field>
        <div className="btn-row" style={{ marginTop: 8 }}>
          <ModuleDraft t={t} />
        </div>
      </Card>
    </div>
  );
}

function ModuleDraft({ t }: { t: Dict }) {
  const { update } = useEditor();
  const [draft, setDraft] = useState('');
  return (
    <>
      <TextInput mono value={draft} placeholder="RTID(Vasebreaker@CurrentLevel)" onChange={setDraft} />
      <button
        type="button"
        className="btn btn--sm"
        disabled={!draft.trim()}
        onClick={() =>
          update((p) => {
            const value = draft.trim();
            if (value && !p.level.extraModules.includes(value)) p.level.extraModules.push(value);
          })
        }
      >
        {t.advanced.addModule}
      </button>
    </>
  );
}
