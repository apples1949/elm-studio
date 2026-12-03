import { useMemo, useState } from 'react';
import { Card, Badge, IconSearch, useToast } from './primitives';
import { reference } from '../core/reference';
import { conditionSections } from '../core/libraries';
import { codexStages, mergeGridItems, mergePlants, mergeZombies, useCodex } from '../core/gameCodex';
import { plantLabel, zhSection, zhStage, zhZombie } from '../core/zh';
import { copyToClipboard } from '../core/platform';
import type { Dict } from '../i18n';

type Tab = 'zombies' | 'plants' | 'stages' | 'gridItems' | 'conditions';

export function ReferenceTab({ t }: { t: Dict }) {
  const [tab, setTab] = useState<Tab>('zombies');
  const [query, setQuery] = useState('');
  const toast = useToast();

  const q = query.trim().toLowerCase();
  const codex = useCodex();
  const allZombies = useMemo(() => mergeZombies(codex), [codex]);
  const allPlants = useMemo(() => mergePlants(codex), [codex]);
  const allGridItems = useMemo(() => mergeGridItems(codex), [codex]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof allZombies>();
    for (const z of allZombies) {
      const list = map.get(z.world) ?? [];
      list.push(z);
      map.set(z.world, list);
    }
    const ordered: { section: string; items: typeof allZombies }[] = [];
    for (const section of reference.sections) {
      const items = map.get(section);
      if (items) {
        ordered.push({ section, items });
        map.delete(section);
      }
    }
    for (const [section, items] of map) ordered.push({ section, items });
    if (!q) return ordered;
    return ordered
      .map((g) => ({
        section: g.section,
        items: g.items.filter((z) => {
          const zh = zhZombie(z.code);
          return (
            z.code.toLowerCase().includes(q) ||
            z.name.toLowerCase().includes(q) ||
            (zh ? zh.toLowerCase().includes(q) : false)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [q, allZombies]);

  const plants = useMemo(() => {
    if (!q) return allPlants;
    return allPlants.filter(
      (p) => p.toLowerCase().includes(q) || plantLabel(p).toLowerCase().includes(q),
    );
  }, [q, allPlants]);

  const gridItemRows = useMemo(() => {
    if (!q) return allGridItems;
    return allGridItems.filter(
      (item) => item.code.toLowerCase().includes(q) || item.name.includes(query) || item.note.includes(query),
    );
  }, [q, query, allGridItems]);
  const conditionGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = conditionSections();
    if (!q) return groups;
    return groups
      .map((group) => ({
        name: group.name,
        entries: group.entries.filter(
          (entry) => entry.code.toLowerCase().includes(q) || entry.name.includes(q),
        ),
      }))
      .filter((group) => group.entries.length > 0);
  }, [query]);

  const stages = useMemo(() => {
    const known = new Set(reference.stages.map((s) => s.name));
    const extra = codexStages(codex)
      .filter((s) => !known.has(s.name))
      .map((s) => ({ name: s.name, label: s.name, objclass: '（来自游戏数据）', resourceGroups: [] as string[] }));
    const all = [...reference.stages, ...extra];
    if (!q) return all;
    return all.filter((s) => {
      const zh = zhStage(s.name);
      return s.name.toLowerCase().includes(q) || (zh ? zh.toLowerCase().includes(q) : false);
    });
  }, [q, codex]);

  const copy = async (code: string, zhName?: string) => {
    const ok = await copyToClipboard(code);
    const label = zhName && zhName !== code ? `${zhName} · ${code}` : code;
    toast(ok ? `${t.common.copied}: ${label}` : code, ok ? 'ok' : 'err');
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.reference.title}</h1>
          <p className="page__sub">{t.reference.subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone="muted">
            {t.reference.source}: {reference.source.version}
          </Badge>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 14, gap: 8 }}>
        <button type="button" className={tab === 'zombies' ? 'btn btn--primary' : 'btn'} onClick={() => setTab('zombies')}>
          {t.reference.zombies} ({reference.zombies.length})
        </button>
        <button type="button" className={tab === 'plants' ? 'btn btn--primary' : 'btn'} onClick={() => setTab('plants')}>
          {t.reference.plants} ({reference.plants.length})
        </button>
        <button type="button" className={tab === 'stages' ? 'btn btn--primary' : 'btn'} onClick={() => setTab('stages')}>
          {t.reference.stages} ({reference.stages.length})
        </button>
        <button type="button" className={tab === 'gridItems' ? 'btn btn--primary' : 'btn'} onClick={() => setTab('gridItems')}>
          {t.reference.gridItemsTab}
        </button>
        <button type="button" className={tab === 'conditions' ? 'btn btn--primary' : 'btn'} onClick={() => setTab('conditions')}>
          {t.reference.conditionsTab}
        </button>
        <div style={{ position: 'relative', marginLeft: 'auto', minWidth: 200, flex: 1, maxWidth: 320 }}>
          <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--text-faint)' }}>
            <IconSearch size={15} />
          </span>
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder={t.common.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {tab === 'zombies' && (
        <Card flush>
          <div className="table-wrap" style={{ maxHeight: '68vh' }}>
            <table className="table" style={{ minWidth: 560 }}>
              <thead>
                <tr>
                  <th>{t.reference.name}</th>
                  <th>{t.reference.code}</th>
                  <th className="num">{t.reference.cost}</th>
                  <th>{t.reference.world}</th>
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.section}>
                  <tr style={{ pointerEvents: 'none' }}>
                    <td colSpan={4} style={{ background: 'var(--bg-card-2)', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-faint)', fontWeight: 650 }}>
                      {zhSection(g.section) ?? g.section} · {g.items.length}
                    </td>
                  </tr>
                  {g.items.map((z) => (
                    <tr key={z.code} onClick={() => copy(z.code, zhZombie(z.code) ?? z.name)} title={t.reference.clickCopy}>
                      <td style={{ whiteSpace: 'nowrap' }}>{zhZombie(z.code) ?? z.name}</td>
                      <td className="mono">{z.code}</td>
                      <td className="num">{z.cost ?? '—'}</td>
                      <td className="faint small" style={{ whiteSpace: 'nowrap' }}>{zhSection(z.world) ?? z.world}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </Card>
      )}

      {tab === 'plants' && (
        <Card>
          <div className="chips">
            {plants.map((p) => (
              <button
                type="button"
                key={p}
                className="chip"
                onClick={() => copy(p, plantLabel(p))}
                title={t.reference.clickCopy}
                style={{ cursor: 'pointer' }}
              >
                <span style={{ fontFamily: 'var(--font)' }}>{plantLabel(p)}</span>
                <span style={{ color: 'var(--text-faint)' }}>{p}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {tab === 'gridItems' && (
        <Card flush>
          <div className="table-wrap" style={{ maxHeight: '68vh' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>{t.reference.name}</th>
                  <th>{t.reference.code}</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                {gridItemRows.map((item) => (
                  <tr key={item.code} onClick={() => copy(item.code)} title={t.reference.clickCopy}>
                    <td>{item.name}</td>
                    <td className="mono">{item.code}</td>
                    <td className="faint small">{item.note || (item.unused ? '未使用' : '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="faint small" style={{ padding: '8px 12px', margin: 0 }}>
            {t.gridItems.hint}
          </p>
        </Card>
      )}

      {tab === 'conditions' && (
        <Card flush>
          <div className="table-wrap" style={{ maxHeight: '68vh' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>{t.reference.name}</th>
                  <th>{t.reference.code}</th>
                  <th>分类</th>
                </tr>
              </thead>
              {conditionGroups.map((group) => (
                <tbody key={group.name}>
                  <tr style={{ pointerEvents: 'none' }}>
                    <td
                      colSpan={3}
                      style={{
                        background: 'var(--bg-card-2)',
                        fontSize: 11,
                        letterSpacing: '0.08em',
                        color: 'var(--text-faint)',
                        fontWeight: 650,
                      }}
                    >
                      {group.name} · {group.entries.length}
                    </td>
                  </tr>
                  {group.entries.map((entry) => (
                    <tr key={`${group.name}-${entry.code}`} onClick={() => copy(entry.code)} title={t.reference.clickCopy}>
                      <td>{entry.name}</td>
                      <td className="mono">{entry.code}</td>
                      <td className="faint small">{group.name}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </Card>
      )}

      {tab === 'stages' && (
        <Card flush>
          <div className="table-wrap" style={{ maxHeight: '68vh' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>{t.reference.name}</th>
                  <th>{t.reference.module}</th>
                  <th>ResourceGroupNames</th>
                </tr>
              </thead>
              <tbody>
                {stages.map((s) => (
                  <tr key={s.name} onClick={() => copy(s.name, zhStage(s.name))} title={t.reference.clickCopy}>
                    <td>
                      <span>{zhStage(s.name) ?? s.name}</span>
                      <span className="mono faint small" style={{ marginLeft: 8 }}>{s.name}</span>
                    </td>
                    <td className="faint small">{s.objclass}</td>
                    <td className="faint small">{s.resourceGroups.slice(0, 4).join(', ')}{s.resourceGroups.length > 4 ? '…' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
