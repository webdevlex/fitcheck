import type { Category, VariantState } from '../types';

/**
 * Stacking rank, bottom (0) to top. A tucked shirt goes under the pants so the
 * waistband covers it; an untucked one goes over the pants and belt. A closed
 * jacket is solid and hides the shirt; an open one has a see-through centre.
 */
export function layerRank(category: Category, state: VariantState = {}): number {
  switch (category) {
    case 'socks': return 0;
    case 'shoes': return 1;
    case 'shirts': return state.tuck === 'tucked' ? 2 : 5;
    case 'pants': return 3;
    case 'belts': return 4;
    case 'jackets': return 6;
    case 'scarves': return 7;
    case 'accessories': return 8;
    case 'hats': return 9;
  }
}

/** Sorts layers bottom-to-top. Ties keep their original order. */
export function layerOrder<T extends { category: Category; state?: VariantState }>(layers: T[]): T[] {
  return layers
    .map((l, i) => ({ l, i, r: layerRank(l.category, l.state) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.l);
}
