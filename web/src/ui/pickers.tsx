import { useMemo, useState } from 'react';
import { Modal, IconSearch, TextInput } from './primitives';
import { reference } from '../core/reference';
import { mergePlants, mergeZombies, useCodex } from '../core/gameCodex';
import { plantLabel, zhSection, zhZombie } from '../core/zh';
import type { ZombieRef } from '../core/types';
import type { Dict } from '../i18n';

export function ZombiePicker({
  t,
  onPick,
  onClose,
  title,
}: {
  t: Dict;
  onPick: (code: string) => void;
  onClose: () => void;
  title: string;
}) {
  const [query, setQuery] = useState('');
  const codex = useCodex();
  const allZombies = useMemo(() => mergeZombies(codex), [codex]);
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

    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered
      .map((g) => ({
        section: g.section,
        items: g.items.filter((z) => {
          const zh = zhZombie(z.code);
          const zhWorld = zhSection(z.world);
          return (
            z.code.includes(q) ||
            z.name.toLowerCase().includes(q) ||
            z.world.toLowerCase().includes(q) ||
            (zh ? zh.toLowerCase().includes(q) : false) ||
            (zhWorld ? zhWorld.toLowerCase().includes(q) : false)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [query, allZombies]);

  return (
    <Modal title={title} onClose={onClose}>
      <div className="search-row">
        <div style={{ position: 'relative', flex: 1 }}>
          <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--text-faint)' }}>
            <IconSearch size={15} />
          </span>
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            autoFocus
            value={query}
            placeholder={t.waves.pickZombie}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {groups.length === 0 && <p className="dim small">没有匹配的僵尸 / no match</p>}
      {groups.map((g) => (
        <div className="picker-group" key={g.section}>
          <div className="picker-group__title">
            {zhSection(g.section) ?? g.section} <span className="faint">· {g.items.length}</span>
          </div>
          <div className="picker-list">
            {g.items.map((z) => (
              <button
                type="button"
                className="picker-item"
                key={z.code}
                onClick={() => onPick(z.code)}
                title={z.name}
              >
                <span>{zhZombie(z.code) ?? z.name}</span>
                <span className="picker-item__code">{z.code}</span>
                <span className="picker-item__cost">{z.cost ?? '—'}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="faint small" style={{ marginTop: 8 }}>
        {t.reference.source}: {reference.source.workbook}
      </p>
    </Modal>
  );
}

export function PlantPicker({
  t,
  selected,
  onToggle,
  onClose,
}: {
  t: Dict;
  selected: string[];
  onToggle: (code: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const codex = useCodex();
  const allPlants = useMemo(() => mergePlants(codex), [codex]);
  const plants = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allPlants;
    return allPlants.filter(
      (p) => p.toLowerCase().includes(q) || plantLabel(p).toLowerCase().includes(q),
    );
  }, [query, allPlants]);

  return (
    <Modal
      title={t.seedbank.pickPlants}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary" onClick={onClose}>
          {t.common.confirm} ({selected.length})
        </button>
      }
    >
      <div className="search-row">
        <TextInput value={query} onChange={setQuery} placeholder={t.seedbank.plantSearch} />
      </div>
      <div className="chips" style={{ marginBottom: 12 }}>
        {selected.map((p) => (
          <span className="chip chip--accent" key={p} title={p}>
            <span style={{ fontFamily: 'var(--font)' }}>{plantLabel(p)}</span>
            <button type="button" className="chip__x" onClick={() => onToggle(p)}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="picker-list">
        {plants.map((p) => (
          <button
            type="button"
            key={p}
            className={selected.includes(p) ? 'picker-item picker-item--active' : 'picker-item'}
            onClick={() => onToggle(p)}
            title={p}
          >
            <span>{plantLabel(p)}</span>
            <span className="mono faint small">{p}</span>
            {selected.includes(p) && <span style={{ marginLeft: 'auto', color: 'var(--accent)' }}>✓</span>}
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function StageInfo({ stageName }: { stageName: string }) {
  const stage = reference.stages.find((s) => s.name === stageName);
  if (!stage) return <span className="faint small">unknown stage</span>;
  return (
    <span className="faint small">
      {stage.module ? String((stage.module as { objclass?: string }).objclass ?? '') : ''} ·{' '}
      {stage.resourceGroups.length} resource groups
    </span>
  );
}

export function zombieName(code: string): string {
  const z: ZombieRef | undefined = reference.zombies.find((x) => x.code === code);
  return zhZombie(code) ?? z?.name ?? code;
}
