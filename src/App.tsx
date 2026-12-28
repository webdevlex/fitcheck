import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, newId } from './api';
import { AddItemModal } from './components/AddItemModal';
import { MePhotoModal } from './components/MePhotoModal';
import { Sidebar } from './components/Sidebar';
import { Stage } from './components/Stage';
import { resolveLayers, setPickVariant, togglePick } from './outfit';
import { STANDIN } from './standin';
import type { Category, ClosetState, Item, Outfit, Pick } from './types';

type Editor = { item?: Item; category?: Category } | null;

/** Drops picks whose item or variation no longer exists. */
function validPicks(items: Item[], picks: Pick[]): Pick[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return picks.flatMap((p) => {
    const item = byId.get(p.itemId);
    if (!item?.variants.length) return [];
    return [item.variants.some((v) => v.id === p.variantId) ? p : { ...p, variantId: item.variants[0].id }];
  });
}

export function App() {
  const [closet, setCloset] = useState<ClosetState | null>(null);
  const [loadError, setLoadError] = useState('');
  const [picks, setPicks] = useState<Pick[]>([]);
  const [loadedOutfitId, setLoadedOutfitId] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor>(null);
  const [editingMe, setEditingMe] = useState(false);

  useEffect(() => {
    api.state().then(
      (s) => {
        setCloset(s);
        const def = s.outfits.find((o) => o.isDefault);
        if (def) {
          setPicks(validPicks(s.items, def.picks));
          setLoadedOutfitId(def.id);
        }
      },
      (e) => setLoadError(e.message),
    );
  }, []);

  const items = closet?.items ?? [];
  const outfits = closet?.outfits ?? [];
  const me = closet?.me ?? STANDIN;

  const shownPicks = useMemo(() => validPicks(items, picks), [items, picks]);
  const layers = useMemo(() => resolveLayers(items, shownPicks, me), [items, shownPicks, me]);

  const upsertItem = useCallback((item: Item | null, removedId?: string) => {
    setCloset((c) => {
      if (!c) return c;
      let list = c.items.filter((i) => i.id !== (item?.id ?? removedId));
      if (item) {
        const idx = c.items.findIndex((i) => i.id === item.id);
        list = idx >= 0 ? c.items.map((i) => (i.id === item.id ? item : i)) : [...c.items, item];
      }
      return { ...c, items: list };
    });
  }, []);

  const saveOutfits = async (next: Outfit[]) => {
    setCloset((c) => (c ? { ...c, outfits: next } : c));
    await api.saveOutfits(next);
  };

  if (loadError) {
    return (
      <div className="boot">
        <h1>fitcheck</h1>
        <p className="error">Couldn't reach the fitcheck server: {loadError}</p>
        <p className="muted">
          Start it with <code>npm run dev</code> in the project folder.
        </p>
      </div>
    );
  }
  if (!closet) return <div className="boot muted">Loading your closet…</div>;

  const wear = (item: Item, variantId?: string) => {
    setPicks((ps) => togglePick(items, validPicks(items, ps), item, variantId));
  };

  return (
    <div className="app">
      <Sidebar
        items={items}
        picks={shownPicks}
        onToggle={(i) => wear(i)}
        onEdit={(item) => setEditor({ item })}
        onAdd={(category) => setEditor({ category })}
      />
      <Stage
        me={me}
        usingStandin={!closet.me}
        layers={layers}
        items={items}
        picks={shownPicks}
        outfits={outfits}
        loadedOutfitId={loadedOutfitId}
        onAdd={() => setEditor({})}
        onEditMe={() => setEditingMe(true)}
        onRemove={(id) => setPicks((ps) => ps.filter((p) => p.itemId !== id))}
        onVariant={(id, vid) => setPicks((ps) => setPickVariant(validPicks(items, ps), id, vid))}
        onEdit={(item) => setEditor({ item })}
        onLoadOutfit={(id) => {
          const o = outfits.find((x) => x.id === id);
          if (o) {
            setPicks(validPicks(items, o.picks));
            setLoadedOutfitId(o.id);
          }
        }}
        onSaveOutfit={(name, asNew) => {
          if (asNew || !loadedOutfitId) {
            const o: Outfit = { id: newId(), name, picks: shownPicks };
            saveOutfits([...outfits, o]);
            setLoadedOutfitId(o.id);
          } else {
            saveOutfits(outfits.map((o) => (o.id === loadedOutfitId ? { ...o, picks: shownPicks } : o)));
          }
        }}
        onDeleteOutfit={(id) => {
          saveOutfits(outfits.filter((o) => o.id !== id));
          setLoadedOutfitId(null);
        }}
        onSetDefault={() => {
          const current = outfits.find((o) => o.id === loadedOutfitId);
          if (current) {
            saveOutfits(outfits.map((o) => ({ ...o, isDefault: o.id === current.id })));
          } else {
            const o: Outfit = { id: newId(), name: 'Default', picks: shownPicks, isDefault: true };
            saveOutfits([...outfits.map((x) => ({ ...x, isDefault: false })), o]);
            setLoadedOutfitId(o.id);
          }
        }}
        onResetDefault={() => {
          const d = outfits.find((o) => o.isDefault);
          if (d) {
            setPicks(validPicks(items, d.picks));
            setLoadedOutfitId(d.id);
          }
        }}
        onClear={() => {
          setPicks([]);
          setLoadedOutfitId(null);
        }}
      />

      {editor && (
        <AddItemModal
          key={editor.item?.id ?? 'new'}
          item={editor.item}
          initialCategory={editor.category}
          allItems={items}
          me={me}
          outfitLayers={layers}
          onChanged={upsertItem}
          onWear={(item, vid) => {
            setPicks((ps) => {
              const cur = validPicks(items, ps);
              return cur.some((p) => p.itemId === item.id)
                ? setPickVariant(cur, item.id, vid)
                : togglePick([...items.filter((i) => i.id !== item.id), item], cur, item, vid);
            });
          }}
          onClose={() => setEditor(null)}
        />
      )}
      {editingMe && (
        <MePhotoModal
          me={closet.me}
          onSaved={(m) => setCloset((c) => (c ? { ...c, me: m } : c))}
          onClose={() => setEditingMe(false)}
        />
      )}
    </div>
  );
}
