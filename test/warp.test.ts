import { describe, expect, it } from 'vitest';
import { planWarp, rowAt } from '../src/render/warp';
import { placeOnBody } from '../src/render/place';
import { STANDIN } from '../src/standin';
import type { AnchorPair } from '../src/types';

// A 200x400 pair of pants with the waistband corners at y=20.
const pantsAnchors: AnchorPair = [{ x: 50, y: 20 }, { x: 150, y: 20 }];

describe('planWarp', () => {
  it('is the identity at default knobs', () => {
    const p = planWarp(200, 400, pantsAnchors, 'pants', {});
    expect(p.outW).toBe(200);
    expect(p.outH).toBe(400);
    expect(p.anchors).toEqual(pantsAnchors);
  });

  it('length stretches only below the waistband for pants', () => {
    const p = planWarp(200, 400, pantsAnchors, 'pants', { length: 1.5 });
    expect(p.outH).toBe(20 + 380 * 1.5);
    expect(p.anchors[0].y).toBe(20);
    expect(rowAt(p, 10).srcY).toBe(10);
    expect(rowAt(p, 20 + 300).srcY).toBeCloseTo(20 + 200);
  });

  it('width leaves the waistband alone and ramps in down the legs', () => {
    const p = planWarp(200, 400, pantsAnchors, 'pants', { width: 1.4 });
    expect(rowAt(p, 20).s).toBe(1);
    expect(rowAt(p, 399).s).toBeCloseTo(1.4);
    const mid = rowAt(p, 20 + p.rampLen / 2).s;
    expect(mid).toBeGreaterThan(1);
    expect(mid).toBeLessThan(1.4);
    // canvas grows to fit, and anchors shift by the padding but keep their spacing
    expect(p.outW).toBeGreaterThan(200);
    expect(p.anchors[1].x - p.anchors[0].x).toBe(100);
  });

  it('sleeve length stretches only the columns outside the shoulders', () => {
    const shirt: AnchorPair = [{ x: 60, y: 30 }, { x: 140, y: 30 }];
    const p = planWarp(200, 300, shirt, 'shirts', { sleeveLength: 1.5 });
    expect(p.colW).toBe(60 * 1.5 + 80 + 60 * 1.5);
    expect(p.anchors[1].x - p.anchors[0].x).toBe(80);
  });

  it('ignores sleeve length for categories without sleeves', () => {
    const p = planWarp(200, 400, pantsAnchors, 'pants', { sleeveLength: 1.5 });
    expect(p.colW).toBe(200);
  });

  it('scales hats uniformly around the band', () => {
    const hat: AnchorPair = [{ x: 20, y: 80 }, { x: 180, y: 80 }];
    const p = planWarp(200, 100, hat, 'hats', { length: 2 });
    expect(p.outH).toBe(200);
    expect(p.anchors[0].y).toBe(160);
    expect(rowAt(p, 0).s).toBe(1);
  });
});

describe('placeOnBody', () => {
  it('snaps the waistband corners onto the waist points', () => {
    const v = { width: 200, height: 400, anchors: pantsAnchors };
    const p = placeOnBody('pants', v, {}, STANDIN);
    const s = p.w / 200;
    const { waistL, waistR } = STANDIN.points;
    expect(p.x + 50 * s).toBeCloseTo(waistL.x);
    expect(p.x + 150 * s).toBeCloseTo(waistR.x);
    expect(p.y + 20 * s).toBeCloseTo(waistL.y);
  });

  it('applies the position knobs', () => {
    const v = { width: 200, height: 400, anchors: pantsAnchors };
    const a = placeOnBody('pants', v, {}, STANDIN);
    const b = placeOnBody('pants', v, { nudgeY: 0.1 }, STANDIN);
    const span = STANDIN.points.waistR.x - STANDIN.points.waistL.x;
    expect(b.y - a.y).toBeCloseTo(0.1 * span);
  });
});
