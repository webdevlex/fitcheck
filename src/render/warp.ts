import { CATEGORY } from '../categories';
import type { AnchorPair, Category, Pt, VariantState } from '../types';

export interface WarpPlan {
  /** Sleeve pass: columns outside the shoulder anchors are stretched by `sleeve`. */
  sleeve: number;
  x0: number;
  x1: number;
  colW: number;
  /** Row pass. */
  anchorY: number;
  lenTop: number;
  lenBottom: number;
  topH: number;
  outW: number;
  outH: number;
  pad: number;
  cx: number;
  width: number;
  ramp: boolean;
  rampLen: number;
  anchors: AnchorPair;
}

/**
 * Pure geometry for the 2D knob preview. Everything is in pixels of the source
 * flat lay. The item is split at its anchor line (shoulders / waistband):
 * - length stretches everything below that line (and above it too, for hats/shoes),
 * - width ramps in below the line, so the waistband / shoulders stay the same size,
 * - sleeve length stretches the columns outside the shoulder anchors.
 * Anchors are reported where they land at "width 1", so width and length change
 * the item's size relative to your body instead of being scaled away.
 */
export function planWarp(
  srcW: number,
  srcH: number,
  anchors: AnchorPair,
  category: Category,
  fit: Record<string, number>,
): WarpPlan {
  const def = CATEGORY[category];
  const width = fit.width ?? 1;
  const length = fit.length ?? 1;
  const sleeve = def.sleeves ? (fit.sleeveLength ?? 1) : 1;
  const ramp = def.warp === 'ramp';

  const x0 = Math.max(0, Math.min(anchors[0].x, anchors[1].x));
  const x1 = Math.min(srcW, Math.max(anchors[0].x, anchors[1].x));
  const colW = x0 * sleeve + (x1 - x0) + (srcW - x1) * sleeve;
  const mapX = (x: number) =>
    x <= x0 ? x * sleeve : x <= x1 ? x0 * sleeve + (x - x0) : x0 * sleeve + (x1 - x0) + (x - x1) * sleeve;

  const anchorY = (anchors[0].y + anchors[1].y) / 2;
  const lenTop = ramp ? 1 : length;
  const topH = anchorY * lenTop;
  const outH = Math.max(1, Math.round(topH + (srcH - anchorY) * length));
  const cx = (mapX(anchors[0].x) + mapX(anchors[1].x)) / 2;
  const grow = Math.max(0, width - 1);
  const pad = Math.ceil(Math.max(cx, colW - cx) * grow);
  const outW = Math.max(1, Math.ceil(colW + 2 * pad));
  const rampLen = Math.max(1, (outH - topH) * 0.25);
  const mapY = (y: number) => (y <= anchorY ? y * lenTop : topH + (y - anchorY) * length);

  const out = anchors.map((a) => ({ x: mapX(a.x) + pad, y: mapY(a.y) })) as AnchorPair;
  return {
    sleeve, x0, x1, colW, anchorY, lenTop, lenBottom: length, topH, outW, outH, pad, cx, width, ramp, rampLen,
    anchors: out,
  };
}

/** For output row y: which source row to read, how tall a slice, and the horizontal scale. */
export function rowAt(p: WarpPlan, y: number): { srcY: number; srcRowH: number; s: number } {
  if (y < p.topH) {
    return { srcY: y / p.lenTop, srcRowH: 1 / p.lenTop, s: p.ramp ? 1 : p.width };
  }
  const below = y - p.topH;
  const s = p.ramp ? 1 + (p.width - 1) * Math.min(1, below / p.rampLen) : p.width;
  return { srcY: p.anchorY + below / p.lenBottom, srcRowH: 1 / p.lenBottom, s };
}

export interface WarpResult {
  canvas: HTMLCanvasElement;
  anchors: AnchorPair;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** Renders the knob preview of a flat lay cutout. */
export function renderWarp(
  img: CanvasImageSource & { width: number; height: number },
  anchors: AnchorPair,
  category: Category,
  fit: Record<string, number>,
  state: VariantState,
): WarpResult {
  const W = img.width;
  const H = img.height;
  const p = planWarp(W, H, anchors, category, fit);

  // Pass 1: sleeves.
  const c1 = canvas(p.colW, H);
  const g1 = c1.getContext('2d')!;
  const slice = (sx: number, sw: number, dx: number, dw: number) => {
    if (sw > 0.5 && dw > 0.5) g1.drawImage(img, sx, 0, sw, H, dx, 0, dw, H);
  };
  slice(0, p.x0, 0, p.x0 * p.sleeve);
  slice(p.x0, p.x1 - p.x0, p.x0 * p.sleeve, p.x1 - p.x0);
  slice(p.x1, W - p.x1, p.x0 * p.sleeve + (p.x1 - p.x0), (W - p.x1) * p.sleeve);

  // Pass 2: rows (length + width).
  const c2 = canvas(p.outW, p.outH);
  const g = c2.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  for (let y = 0; y < p.outH; y++) {
    const r = rowAt(p, y);
    if (r.srcY >= H) break;
    const dw = c1.width * r.s;
    g.drawImage(c1, 0, r.srcY, c1.width, Math.min(r.srcRowH, H - r.srcY), p.pad + p.cx - p.cx * r.s, y, dw, 1);
  }

  const [a, b] = p.anchors;
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;

  // Tuck: hide the shirt below the tuck line (all of it, or one front side).
  if (category === 'shirts' && (state.tuck === 'tucked' || state.tuck === 'half')) {
    const cutY = Math.round(p.outH * (fit.tuckLine ?? 0.7));
    if (state.tuck === 'tucked') g.clearRect(0, cutY, c2.width, c2.height - cutY);
    else g.clearRect(0, cutY, midX, c2.height - cutY);
  }

  // Cuff: fold the bottom of each leg up over itself.
  if (category === 'pants' && state.cuffed) {
    const bottom = lastOpaqueRow(g, c2.width, c2.height) + 1;
    const cuff = Math.max(2, Math.round(p.outH * (fit.cuffHeight ?? 0.035)));
    const top = bottom - 2 * cuff;
    if (top > 0) {
      const hem = canvas(c2.width, cuff);
      hem.getContext('2d')!.drawImage(c2, 0, bottom - cuff, c2.width, cuff, 0, 0, c2.width, cuff);
      g.clearRect(0, bottom - cuff, c2.width, cuff);
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.translate(0, top + cuff);
      g.scale(1, -1); // the folded hem shows upside down
      g.drawImage(hem, 0, 0);
      g.restore();
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(0,0,0,0.10)';
      g.fillRect(0, top, c2.width, cuff);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, top, c2.width, Math.max(1, cuff * 0.08));
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(0, top + cuff - Math.max(1, cuff * 0.06), c2.width, Math.max(1, cuff * 0.06));
      g.restore();
    }
  }

  // Open jacket: cut a widening opening down the front so what's underneath shows.
  if (category === 'jackets' && state.closure === 'open') {
    const open = fit.openWidth ?? 0.3;
    const yTop = midY - span * 0.05;
    const topW = open * span * 0.45;
    const botW = open * span;
    const poly = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(midX - topW / 2, yTop);
      ctx.lineTo(midX + topW / 2, yTop);
      ctx.lineTo(midX + botW / 2, c2.height);
      ctx.lineTo(midX - botW / 2, c2.height);
      ctx.closePath();
    };
    g.save();
    g.globalCompositeOperation = 'source-atop';
    poly(g);
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.lineWidth = Math.max(2, span * 0.025);
    g.stroke();
    g.restore();
    g.save();
    g.globalCompositeOperation = 'destination-out';
    poly(g);
    g.fill();
    g.restore();
  }

  return { canvas: c2, anchors: p.anchors };
}

function lastOpaqueRow(g: CanvasRenderingContext2D, w: number, h: number): number {
  const data = g.getImageData(0, 0, w, h).data;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) return y;
  }
  return h - 1;
}

export const midpoint = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
