import { COLORS } from '../categories';
import { emptyFilters, filterOptions, type Filters } from '../filter';
import type { Item } from '../types';

const GROUPS: { key: keyof Filters; label: string; opt: keyof ReturnType<typeof filterOptions> }[] = [
  { key: 'colors', label: 'Color', opt: 'colors' },
  { key: 'eras', label: 'Era', opt: 'eras' },
  { key: 'brands', label: 'Brand / maker', opt: 'brands' },
  { key: 'materials', label: 'Material', opt: 'materials' },
  { key: 'tags', label: 'Tags', opt: 'tags' },
];

export function FilterBar({ items, value, onChange }: { items: Item[]; value: Filters; onChange: (f: Filters) => void }) {
  const opts = filterOptions(items);
  const toggle = (key: keyof Filters, v: string) => {
    const cur = value[key];
    onChange({ ...value, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  const hasAny = GROUPS.some((g) => opts[g.opt].length);
  return (
    <div className="filterbar">
      {!hasAny && <p className="muted small">Add items with colors, eras, brands or tags to filter by them.</p>}
      {GROUPS.map((g) =>
        opts[g.opt].length ? (
          <div key={g.key} className="filter-group">
            <div className="filter-label">{g.label}</div>
            <div className="chips">
              {opts[g.opt].map((v) => {
                const color = g.key === 'colors' ? COLORS.find((c) => c.name === v.toLowerCase()) : undefined;
                return (
                  <button
                    key={v}
                    className={`chip ${value[g.key].includes(v) ? 'on' : ''}`}
                    onClick={() => toggle(g.key, v)}
                  >
                    {color && <span className="swatch" style={{ background: color.hex }} />}
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null,
      )}
      {hasAny && (
        <button className="link" onClick={() => onChange(emptyFilters())}>
          Clear filters
        </button>
      )}
    </div>
  );
}
