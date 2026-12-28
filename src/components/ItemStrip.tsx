import type { CategoryDef } from '../categories';
import type { Item } from '../types';

interface Props {
  def: CategoryDef;
  items: Item[];
  worn: Set<string>;
  onToggle: (item: Item) => void;
  onEdit: (item: Item) => void;
  onAdd: () => void;
}

export function addLabel(def: CategoryDef) {
  const s = def.singular;
  if (s.endsWith('s')) return `Add ${s}`; // pants, shoes, socks
  return `Add ${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`;
}

export const thumbOf = (item: Item) => item.variants[0]?.image ?? item.flatlay;

export function ItemStrip({ def, items, worn, onToggle, onEdit, onAdd }: Props) {
  if (!items.length) {
    return (
      <div className="strip-empty">
        <button className="add-big" onClick={onAdd}>
          <span className="plus">+</span>
          {addLabel(def)}
        </button>
      </div>
    );
  }
  return (
    <div className="strip" role="list">
      {items.map((item) => (
        <div key={item.id} role="listitem" className={`tile ${worn.has(item.id) ? 'worn' : ''}`}>
          <button
            className="tile-img checker"
            onClick={() => (item.variants.length ? onToggle(item) : onEdit(item))}
            title={worn.has(item.id) ? 'Take off' : 'Put on'}
          >
            <img src={thumbOf(item)} alt={item.name} loading="lazy" />
            {item.variants.length > 1 && <span className="badge">{item.variants.length}</span>}
          </button>
          <div className="tile-foot">
            <span className="tile-name" title={item.name}>
              {item.name}
            </span>
            <button className="icon-btn" onClick={() => onEdit(item)} title="Edit item" aria-label={`Edit ${item.name}`}>
              ✎
            </button>
          </div>
        </div>
      ))}
      <button className="tile tile-add" onClick={onAdd} title={`Add ${def.singular}`}>
        +
      </button>
    </div>
  );
}
