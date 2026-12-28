import { describe, expect, it } from 'vitest';
import { emptyFilters, filterItems, filterOptions, matchesSearch } from '../src/filter';
import type { Item } from '../src/types';

const item = (o: Partial<Item>): Item => ({
  id: o.name ?? 'x', name: 'x', category: 'shirts', colors: [], tags: [], flatlay: '', flatlayWidth: 1, flatlayHeight: 1,
  anchors: [{ x: 0, y: 0 }, { x: 1, y: 0 }], variants: [], createdAt: 0, ...o,
});

const closet = [
  item({ name: 'P43 HBT pants', category: 'pants', colors: ['olive'], era: '1940s', brand: 'US Army', material: 'HBT cotton', tags: ['military'] }),
  item({ name: 'Cyclist jacket', category: 'jackets', colors: ['blue'], era: '1950s', material: 'cotton', tags: ['workwear', 'french'] }),
  item({ name: 'Bowling shirt', colors: ['black', 'red'], era: '1970s', tags: ['souvenir'] }),
];

describe('search', () => {
  it('matches name, brand, material and tags, case-insensitively', () => {
    expect(matchesSearch(closet[0], 'hbt')).toBe(true);
    expect(matchesSearch(closet[0], 'us army')).toBe(true);
    expect(matchesSearch(closet[1], 'French')).toBe(true);
    expect(matchesSearch(closet[1], 'army')).toBe(false);
  });
  it('requires every word to match', () => {
    expect(filterItems(closet, 'cotton 1950s', emptyFilters()).map((i) => i.name)).toEqual(['Cyclist jacket']);
  });
});

describe('filters', () => {
  it('ORs values within a group', () => {
    const f = { ...emptyFilters(), colors: ['olive', 'blue'] };
    expect(filterItems(closet, '', f)).toHaveLength(2);
  });
  it('ANDs across groups', () => {
    const f = { ...emptyFilters(), colors: ['olive', 'blue'], tags: ['workwear'] };
    expect(filterItems(closet, '', f).map((i) => i.name)).toEqual(['Cyclist jacket']);
  });
  it('lists the distinct values present in the closet', () => {
    const o = filterOptions(closet);
    expect(o.eras).toEqual(['1940s', '1950s', '1970s']);
    expect(o.colors).toEqual(['black', 'blue', 'olive', 'red']);
    expect(o.brands).toEqual(['US Army']);
  });
});
