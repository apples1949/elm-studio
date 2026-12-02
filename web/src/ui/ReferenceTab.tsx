import { useMemo, useState } from 'react';
import { Card, Badge, IconSearch, useToast } from './primitives';
import { reference, zombiesBySection } from '../core/reference';
import { copyToClipboard } from '../core/platform';
import type { Dict } from '../i18n';

type Tab = 'zombies' | 'plants' | 'stages';

export function ReferenceTab({ t }: { t: Dict }) {
  const [tab, setTab] = useState<Tab>('zombies');
  const [query, setQuery] = useState('');
  const toast = useToast();

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = zombiesBySection();
    if (!q) return all;
    return all
      .map((g) => ({
        section: g.section,
        items: g.items.filter((z) => z.code.includes(q) || z.name.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0);
  }, [query]);

  const plants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? reference.plants.filter((p) => p.includes(q)) : reference.plants;
  }, [query]);

  const stages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? reference.stages.filter((s) => s.name.toLowerCase().includes(q)) : reference.stages;
  }, [query]);

  const copy = async (code: string) => {
    const ok = await copyToClipboard(code);
    toast(ok ? `${t.common.copied}: ${code}` : code, ok ? 'ok' : 'err');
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
            <table className="table">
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
                      {g.section} · {g.items.length}
                    </td>
                  </tr>
                  {g.items.map((z) => (
                    <tr key={z.code} onClick={() => copy(z.code)} title={t.reference.clickCopy}>
                      <td>{z.name}</td>
                      <td className="mono">{z.code}</td>
                      <td className="num">{z.cost ?? '—'}</td>
                      <td className="faint small">{z.world}</td>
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
              <button type="button" key={p} className="chip" onClick={() => copy(p)} style={{ cursor: 'pointer' }}>
                {p}
              </button>
            ))}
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
                  <tr key={s.name} onClick={() => copy(s.name)} title={t.reference.clickCopy}>
                    <td className="mono">{s.name}</td>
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
