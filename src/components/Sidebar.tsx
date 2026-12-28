import { useMemo, useState } from 'react';
import { CATEGORIES } from '../categories';
import { activeFilterCount, emptyFilters, filterItems, type Filters } from '../filter';
import type { Category, Item, Pick } from '../types';
import { CategorySection } from './CategorySection';
import { FilterBar } from './FilterBar';

interface Props {
  items: Item[];
  picks: Pick[];
  onToggle: (item: Item) => void;
  onEdit: (item: Item) => void;
  onAdd: (category: Category) => void;
}

export function Sidebar({ items, picks, onToggle, onEdit, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [open, setOpen] = useState<Set<Category>>(() => new Set(items.map((i) => i.category)));

  const searching = query.trim() !== '' || activeFilterCount(filters) > 0;
  const shown = useMemo(() => filterItems(items, query, filters), [items, query, filters]);
  const worn = useMemo(() => new Set(picks.map((p) => p.itemId)), [picks]);

  const toggleOpen = (c: Category) =>
    setOpen((s) => {
      const n = new Set(s);
      n.has(c) ? n.delete(c) : n.add(c);
      return n;
    });

  const count = activeFilterCount(filters);

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">fitcheck</span>
        <span className="muted small">{items.length} items</span>
      </div>
      <div className="search-row">
        <input
          className="search"
          type="search"
          placeholder="Search name, brand, tag…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          className={`btn filter-btn ${showFilters || count ? 'on' : ''}`}
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
        >
          Filter{count ? ` · ${count}` : ''}
        </button>
      </div>
      {showFilters && <FilterBar items={items} value={filters} onChange={setFilters} />}

      <div className="categories">
        {CATEGORIES.map((c) => {
          const inCat = shown.filter((i) => i.category === c.id);
          const total = items.filter((i) => i.category === c.id).length;
          if (searching && !inCat.length) return null;
          return (
            <CategorySection
              key={c.id}
              def={c}
              items={inCat}
              total={total}
              expanded={searching || open.has(c.id)}
              onToggleExpanded={() => toggleOpen(c.id)}
              worn={worn}
              onToggle={onToggle}
              onEdit={onEdit}
              onAdd={() => onAdd(c.id)}
            />
          );
        })}
        {searching && !shown.length && <p className="muted empty-search">Nothing matches.</p>}
      </div>
    </aside>
  );
}
