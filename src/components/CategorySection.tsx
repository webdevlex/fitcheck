import type { CategoryDef } from '../categories';
import type { Item } from '../types';
import { ItemStrip } from './ItemStrip';

interface Props {
  def: CategoryDef;
  items: Item[];
  total: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  worn: Set<string>;
  onToggle: (item: Item) => void;
  onEdit: (item: Item) => void;
  onAdd: () => void;
}

export function CategorySection({ def, items, total, expanded, onToggleExpanded, worn, onToggle, onEdit, onAdd }: Props) {
  const wornHere = items.filter((i) => worn.has(i.id)).length;
  return (
    <section className={`category ${expanded ? 'open' : ''}`}>
      <button className="category-head" onClick={onToggleExpanded} aria-expanded={expanded}>
        <span className="chev">{expanded ? '▾' : '▸'}</span>
        <span className="category-name">{def.label}</span>
        {wornHere > 0 && <span className="wearing-dot" title="Wearing" />}
        <span className="muted small count">{total}</span>
      </button>
      {expanded && <ItemStrip def={def} items={items} worn={worn} onToggle={onToggle} onEdit={onEdit} onAdd={onAdd} />}
    </section>
  );
}
