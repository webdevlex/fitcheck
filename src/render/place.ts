import { CATEGORY } from '../categories';
import type { AnchorPair, Category, Me, Pt } from '../types';

export interface Placement {
  x: number;
  y: number;
  w: number;
  h: number;
}

const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Scales and moves an item image so its two anchor points land on the matching
 * body points, then applies the variation's position knobs.
 */
export function placeOnBody(
  category: Category,
  image: { width: number; height: number; anchors: AnchorPair },
  fit: Record<string, number>,
  me: Pick<Me, 'points'>,
): Placement {
  const [pa, pb] = CATEGORY[category].body;
  const b1 = me.points[pa];
  const b2 = me.points[pb];
  const [a1, a2] = image.anchors;
  const bodySpan = dist(b1, b2) || 1;
  const s = (bodySpan / (dist(a1, a2) || 1)) * (fit.nudgeScale ?? 1);
  const am = mid(a1, a2);
  const bm = mid(b1, b2);
  return {
    x: bm.x - am.x * s + (fit.nudgeX ?? 0) * bodySpan,
    y: bm.y - am.y * s + (fit.nudgeY ?? 0) * bodySpan,
    w: image.width * s,
    h: image.height * s,
  };
}
