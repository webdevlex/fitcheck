import type { Item } from './types';

export interface Filters {
  colors: string[];
  eras: string[];
  brands: string[];
  materials: string[];
  tags: string[];
}

export const emptyFilters = (): Filters => ({ colors: [], eras: [], brands: [], materials: [], tags: [] });

export const activeFilterCount = (f: Filters) =>
  f.colors.length + f.eras.length + f.brands.length + f.materials.length + f.tags.length;

const norm = (s: string | undefined) => (s ?? '').trim().toLowerCase();

/** Search matches name, brand, material, era, colors and tags. Every word must match. */
export function matchesSearch(item: Item, query: string): boolean {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [item.name, item.brand, item.material, item.era, ...item.colors, ...item.tags].map(norm).join(' ');
  return words.every((w) => hay.includes(w));
}

/** Within one filter group any value may match (OR); across groups all must match (AND). */
export function matchesFilters(item: Item, f: Filters): boolean {
  const any = (wanted: string[], have: string[]) =>
    !wanted.length || wanted.some((w) => have.map(norm).includes(norm(w)));
  return (
    any(f.colors, item.colors) &&
    any(f.eras, item.era ? [item.era] : []) &&
    any(f.brands, item.brand ? [item.brand] : []) &&
    any(f.materials, item.material ? [item.material] : []) &&
    any(f.tags, item.tags)
  );
}

export const filterItems = (items: Item[], query: string, f: Filters) =>
  items.filter((i) => matchesSearch(i, query) && matchesFilters(i, f));

/** The distinct values present in the closet, for the filter chips. */
export function filterOptions(items: Item[]) {
  const uniq = (xs: (string | undefined)[]) =>
    [...new Map(xs.filter((x): x is string => !!x && !!x.trim()).map((x) => [norm(x), x.trim()])).values()].sort(
      (a, b) => a.localeCompare(b),
    );
  return {
    colors: uniq(items.flatMap((i) => i.colors)),
    eras: uniq(items.map((i) => i.era)),
    brands: uniq(items.map((i) => i.brand)),
    materials: uniq(items.map((i) => i.material)),
    tags: uniq(items.flatMap((i) => i.tags)),
  };
}
