import { CATEGORY } from './categories';
import { layerOrder } from './render/layers';
import { placeOnBody } from './render/place';
import type { AnchorPair, Category, Item, Me, Pick, VariantState } from './types';

export interface Layer {
  key: string;
  category: Category;
  state: VariantState;
  href: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function layerFor(
  key: string,
  category: Category,
  v: { image: string; width: number; height: number; anchors: AnchorPair; fit: Record<string, number>; state: VariantState },
  me: Me,
): Layer {
  const p = placeOnBody(category, v, v.fit, me);
  return { key, category, state: v.state, href: v.image, ...p };
}

/** Turns the worn picks into positioned image layers, bottom to top. */
export function resolveLayers(items: Item[], picks: Pick[], me: Me): Layer[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const layers: Layer[] = [];
  for (const p of picks) {
    const item = byId.get(p.itemId);
    const v = item?.variants.find((x) => x.id === p.variantId) ?? item?.variants[0];
    if (item && v) layers.push(layerFor(item.id, item.category, v, me));
  }
  return layerOrder(layers);
}

/** Puts an item on (replacing whatever was worn in that category) or takes it off. */
export function togglePick(items: Item[], picks: Pick[], item: Item, variantId?: string): Pick[] {
  const vid = variantId ?? item.variants[0]?.id;
  if (!vid) return picks;
  const current = picks.find((p) => p.itemId === item.id);
  if (current && (!variantId || current.variantId === variantId)) {
    return picks.filter((p) => p.itemId !== item.id);
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const multi = CATEGORY[item.category].multi;
  const kept = picks.filter(
    (p) => p.itemId !== item.id && (multi || byId.get(p.itemId)?.category !== item.category),
  );
  return [...kept, { itemId: item.id, variantId: vid }];
}

export function setPickVariant(picks: Pick[], itemId: string, variantId: string): Pick[] {
  return picks.map((p) => (p.itemId === itemId ? { ...p, variantId } : p));
}
