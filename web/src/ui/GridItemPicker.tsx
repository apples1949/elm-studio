import { useMemo, useState } from 'react';
import { Modal, IconSearch } from './primitives';
import { mergeGridItems, useCodex } from '../core/gameCodex';
import type { Dict } from '../i18n';

/** Picker for grid item (obstacle) codenames such as `gravestone_egypt`. */
export function GridItemPicker({
  t,
  selected,
  onPick,
  onClose,
  title,
  gravestonesOnly,
}: {
  t: Dict;
  selected?: string;
  onPick: (code: string) => void;
  onClose: () => void;
  title?: string;
  gravestonesOnly?: boolean;
}) {
  const [query, setQuery] = useState('');
  const codex = useCodex();
  const all = useMemo(() => mergeGridItems(codex), [codex]);
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? all.filter(
          (item) =>
            item.code.toLowerCase().includes(q) || item.name.includes(query) || item.note.includes(query),
        )
      : all;
    if (gravestonesOnly) list = list.filter((item) => item.code.startsWith('gravestone'));
    return list;
  }, [query, gravestonesOnly, all]);

  return (
    <Modal title={title ?? t.gridItems.pick} onClose={onClose}>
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
            placeholder={t.gridItems.search}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {items.length === 0 && <p className="dim small">没有匹配的障碍物 / no match</p>}
      <div className="picker-list">
        {items.map((item) => (
          <button
            type="button"
            key={item.code}
            className={selected === item.code ? 'picker-item picker-item--active' : 'picker-item'}
            onClick={() => {
              onPick(item.code);
              onClose();
            }}
          >
            <span>{item.name}</span>
            {item.note && <span className="faint small">（{item.note}）</span>}
            <span className="picker-item__code">{item.code}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
