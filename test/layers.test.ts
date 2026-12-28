import { describe, expect, it } from 'vitest';
import { layerOrder } from '../src/render/layers';
import type { Category, VariantState } from '../src/types';

const L = (category: Category, state: VariantState = {}, name: string = category) => ({ category, state, name });
const names = (xs: { name: string }[]) => xs.map((x) => x.name);

describe('layerOrder', () => {
  it('puts an untucked shirt over the pants and belt, under the jacket', () => {
    const out = layerOrder([L('jackets'), L('shirts', { tuck: 'untucked' }), L('belts'), L('pants'), L('shoes'), L('socks'), L('hats')]);
    expect(names(out)).toEqual(['socks', 'shoes', 'pants', 'belts', 'shirts', 'jackets', 'hats']);
  });

  it('puts a tucked shirt under the pants so the waistband covers it', () => {
    const out = layerOrder([L('pants'), L('shirts', { tuck: 'tucked' }), L('belts')]);
    expect(names(out)).toEqual(['shirts', 'pants', 'belts']);
  });

  it('keeps a front-tucked shirt over the pants (the tucked side is cut away)', () => {
    const out = layerOrder([L('shirts', { tuck: 'half' }), L('pants')]);
    expect(names(out)).toEqual(['pants', 'shirts']);
  });

  it('keeps the shirt under the jacket whether the jacket is open or closed', () => {
    for (const closure of ['open', 'closed'] as const) {
      const out = layerOrder([L('jackets', { closure }), L('shirts')]);
      expect(names(out)).toEqual(['shirts', 'jackets']);
    }
  });

  it('keeps the original order for items on the same layer', () => {
    const out = layerOrder([L('accessories', {}, 'watch'), L('accessories', {}, 'chain')]);
    expect(names(out)).toEqual(['watch', 'chain']);
  });
});
