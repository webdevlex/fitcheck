import { useState } from 'react';
import { CATEGORY } from '../categories';
import type { Layer } from '../outfit';
import type { Item, Me, Outfit, Pick } from '../types';
import { Figure } from './Figure';
import { thumbOf } from './ItemStrip';

interface Props {
  me: Me;
  usingStandin: boolean;
  layers: Layer[];
  items: Item[];
  picks: Pick[];
  outfits: Outfit[];
  loadedOutfitId: string | null;
  onAdd: () => void;
  onEditMe: () => void;
  onRemove: (itemId: string) => void;
  onVariant: (itemId: string, variantId: string) => void;
  onEdit: (item: Item) => void;
  onLoadOutfit: (id: string) => void;
  onSaveOutfit: (name: string, asNew: boolean) => void;
  onDeleteOutfit: (id: string) => void;
  onSetDefault: () => void;
  onResetDefault: () => void;
  onClear: () => void;
}

export function Stage(p: Props) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const byId = new Map(p.items.map((i) => [i.id, i]));
  const loaded = p.outfits.find((o) => o.id === p.loadedOutfitId);
  const defaultOutfit = p.outfits.find((o) => o.isDefault);

  const worn = p.picks
    .map((pk) => ({ pk, item: byId.get(pk.itemId) }))
    .filter((x): x is { pk: Pick; item: Item } => !!x.item);

  return (
    <main className="stage">
      <header className="stage-bar">
        <select
          className="outfit-select"
          value={p.loadedOutfitId ?? ''}
          onChange={(e) => e.target.value && p.onLoadOutfit(e.target.value)}
          aria-label="Saved outfits"
        >
          <option value="">{p.outfits.length ? 'Saved outfits…' : 'No saved outfits yet'}</option>
          {p.outfits.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
              {o.isDefault ? ' (default)' : ''}
            </option>
          ))}
        </select>
        {naming ? (
          <form
            className="name-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) p.onSaveOutfit(name.trim(), true);
              setNaming(false);
              setName('');
            }}
          >
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Outfit name" />
            <button className="btn primary" type="submit">
              Save
            </button>
            <button className="btn" type="button" onClick={() => setNaming(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <>
            {loaded && (
              <button className="btn" onClick={() => p.onSaveOutfit(loaded.name, false)} title={`Update "${loaded.name}"`}>
                Update outfit
              </button>
            )}
            <button className="btn" onClick={() => setNaming(true)} disabled={!p.picks.length}>
              Save as new
            </button>
            <button className="btn" onClick={p.onSetDefault} title="Show this outfit every time you open fitcheck">
              Make default
            </button>
            {defaultOutfit && (
              <button className="btn" onClick={p.onResetDefault}>
                Reset to default
              </button>
            )}
            {loaded && (
              <button
                className="btn danger-text"
                onClick={() => confirm(`Delete the outfit "${loaded.name}"?`) && p.onDeleteOutfit(loaded.id)}
              >
                Delete
              </button>
            )}
          </>
        )}
        <span className="spacer" />
        <button className="btn" onClick={p.onEditMe}>
          {p.usingStandin ? 'Add a photo of me' : 'My photo'}
        </button>
        <button className="add-fab" onClick={p.onAdd} title="Add a new item" aria-label="Add a new item">
          +
        </button>
      </header>

      <div className="figure-wrap">
        <Figure me={p.me} layers={p.layers} />
        {p.usingStandin && (
          <div className="standin-note">
            This is a stand-in. <button className="link" onClick={p.onEditMe}>Add a photo of yourself</button> to try
            clothes on you.
          </div>
        )}
      </div>

      <footer className="wearing">
        {worn.length === 0 ? (
          <span className="muted small">Not wearing anything yet. Pick items from the left.</span>
        ) : (
          <>
            {worn.map(({ pk, item }) => (
              <div key={item.id} className="wear-chip">
                <img className="checker" src={thumbOf(item)} alt="" />
                <div className="wear-text">
                  <span className="wear-name">{item.name}</span>
                  {item.variants.length > 1 ? (
                    <select value={pk.variantId} onChange={(e) => p.onVariant(item.id, e.target.value)} aria-label="Variation">
                      {item.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="muted small">{item.variants[0]?.label ?? CATEGORY[item.category].singular}</span>
                  )}
                </div>
                <button className="icon-btn" onClick={() => p.onEdit(item)} title="Edit" aria-label={`Edit ${item.name}`}>
                  ✎
                </button>
                <button className="icon-btn" onClick={() => p.onRemove(item.id)} title="Take off" aria-label={`Take off ${item.name}`}>
                  ×
                </button>
              </div>
            ))}
            <button className="link small" onClick={p.onClear}>
              Clear all
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
