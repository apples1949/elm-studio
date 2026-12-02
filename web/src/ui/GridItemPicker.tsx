import { useMemo, useState } from 'react';
import { Modal, IconSearch } from './primitives';
import { filterGridItems } from '../core/libraries';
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
  const items = useMemo(() => {
    const list = filterGridItems(query);
    return gravestonesOnly ? list.filter((item) => item.code.startsWith('gravestone')) : list;
  }, [query, gravestonesOnly]);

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
