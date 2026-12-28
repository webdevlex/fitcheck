import type { BodyPoint, Category, VariantState } from './types';

export type Knob =
  | {
      kind: 'range';
      key: string;
      label: string;
      min: number;
      max: number;
      step: number;
      default: number;
      format?: (v: number) => string;
      showIf?: (s: VariantState) => boolean;
    }
  | {
      kind: 'toggle';
      key: 'cuffed';
      label: string;
      default: boolean;
      showIf?: (s: VariantState) => boolean;
    }
  | {
      kind: 'choice';
      key: 'closure' | 'tuck';
      label: string;
      options: { value: string; label: string }[];
      default: string;
      showIf?: (s: VariantState) => boolean;
    };

export interface CategoryDef {
  id: Category;
  label: string;
  singular: string;
  /** Can more than one item from this category be worn at once? */
  multi?: boolean;
  /** Body points the item's two anchors snap to. */
  body: [BodyPoint, BodyPoint];
  /** What to tap on the flat lay, left then right (as you look at the photo). */
  anchorHint: [string, string];
  /**
   * 'ramp' = width grows gradually below the anchor line (pants legs, shirt body)
   * so the waistband / shoulders stay put. 'uniform' = scale the whole item.
   */
  warp: 'ramp' | 'uniform';
  sleeves?: boolean;
  knobs: Knob[];
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const signedPct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;

const width = (min = 0.7, max = 1.5): Knob => ({
  kind: 'range', key: 'width', label: 'Width', min, max, step: 0.01, default: 1, format: pct,
});
const length = (label = 'Length', min = 0.6, max = 1.4): Knob => ({
  kind: 'range', key: 'length', label, min, max, step: 0.01, default: 1, format: pct,
});
const sleeves: Knob = {
  kind: 'range', key: 'sleeveLength', label: 'Sleeve length', min: 0.5, max: 1.5, step: 0.01, default: 1, format: pct,
};

/** Position knobs every item gets, to fine-tune how it sits on you. */
export const POSITION_KNOBS: Knob[] = [
  { kind: 'range', key: 'nudgeX', label: 'Move left / right', min: -0.6, max: 0.6, step: 0.01, default: 0, format: signedPct },
  { kind: 'range', key: 'nudgeY', label: 'Move up / down', min: -0.6, max: 0.6, step: 0.01, default: 0, format: signedPct },
  { kind: 'range', key: 'nudgeScale', label: 'Overall size', min: 0.6, max: 1.5, step: 0.01, default: 1, format: pct },
];

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'hats', label: 'Hats', singular: 'hat', body: ['headL', 'headR'],
    anchorHint: ['Left edge of the hat band', 'Right edge of the hat band'],
    warp: 'uniform', knobs: [width(), length('Height')],
  },
  {
    id: 'scarves', label: 'Scarves', singular: 'scarf', body: ['shoulderL', 'shoulderR'],
    anchorHint: ['Where it sits on the left shoulder', 'Where it sits on the right shoulder'],
    warp: 'ramp', knobs: [width(), length()],
  },
  {
    id: 'jackets', label: 'Jackets', singular: 'jacket', body: ['shoulderL', 'shoulderR'],
    anchorHint: ['Left shoulder seam', 'Right shoulder seam'],
    warp: 'ramp', sleeves: true,
    knobs: [
      width(), length(), sleeves,
      {
        kind: 'choice', key: 'closure', label: 'Zipped / buttoned', default: 'closed',
        options: [{ value: 'closed', label: 'Closed' }, { value: 'open', label: 'Open' }],
      },
      {
        kind: 'range', key: 'openWidth', label: 'How open', min: 0.05, max: 0.7, step: 0.01, default: 0.3, format: pct,
        showIf: (s) => s.closure === 'open',
      },
    ],
  },
  {
    id: 'shirts', label: 'Shirts', singular: 'shirt', body: ['shoulderL', 'shoulderR'],
    anchorHint: ['Left shoulder seam', 'Right shoulder seam'],
    warp: 'ramp', sleeves: true,
    knobs: [
      width(), length(), sleeves,
      {
        kind: 'choice', key: 'tuck', label: 'Tuck', default: 'untucked',
        options: [
          { value: 'untucked', label: 'Untucked' },
          { value: 'tucked', label: 'Tucked' },
          { value: 'half', label: 'Front tuck' },
        ],
      },
      {
        kind: 'range', key: 'tuckLine', label: 'Tuck line', min: 0.3, max: 0.95, step: 0.01, default: 0.7, format: pct,
        showIf: (s) => s.tuck === 'tucked' || s.tuck === 'half',
      },
    ],
  },
  {
    id: 'pants', label: 'Pants', singular: 'pants', body: ['waistL', 'waistR'],
    anchorHint: ['Left corner of the waistband', 'Right corner of the waistband'],
    warp: 'ramp',
    knobs: [
      width(0.6, 1.8), length(),
      { kind: 'toggle', key: 'cuffed', label: 'Cuffed', default: false },
      {
        kind: 'range', key: 'cuffHeight', label: 'Cuff height', min: 0.01, max: 0.1, step: 0.005, default: 0.035, format: pct,
        showIf: (s) => !!s.cuffed,
      },
    ],
  },
  {
    id: 'shoes', label: 'Shoes', singular: 'shoes', body: ['ankleL', 'ankleR'],
    anchorHint: ['Outer side of the left shoe opening', 'Outer side of the right shoe opening'],
    warp: 'uniform', knobs: [width(), length('Height')],
  },
  {
    id: 'socks', label: 'Socks', singular: 'socks', body: ['ankleL', 'ankleR'],
    anchorHint: ['Outer edge of the left sock at the ankle', 'Outer edge of the right sock at the ankle'],
    warp: 'uniform', knobs: [width(), length('Height')],
  },
  {
    id: 'belts', label: 'Belts', singular: 'belt', body: ['waistL', 'waistR'],
    anchorHint: ['Left end of the visible belt', 'Right end of the visible belt'],
    warp: 'uniform', knobs: [width(), length('Thickness')],
  },
  {
    id: 'accessories', label: 'Accessories', singular: 'accessory', multi: true, body: ['shoulderL', 'shoulderR'],
    anchorHint: ['Left edge of the piece', 'Right edge of the piece'],
    warp: 'uniform', knobs: [width(), length('Height')],
  },
];

export const CATEGORY: Record<Category, CategoryDef> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<Category, CategoryDef>;

export function allKnobs(category: Category): Knob[] {
  return [...CATEGORY[category].knobs, ...POSITION_KNOBS];
}

export function defaultFit(category: Category): Record<string, number> {
  const fit: Record<string, number> = {};
  for (const k of allKnobs(category)) if (k.kind === 'range') fit[k.key] = k.default;
  return fit;
}

export function defaultState(category: Category): VariantState {
  const s: VariantState = {};
  for (const k of allKnobs(category)) {
    if (k.kind === 'toggle') s[k.key] = k.default;
    if (k.kind === 'choice') (s as any)[k.key] = k.default;
  }
  return s;
}

/** A sensible automatic label for a variation, e.g. "Cuffed · Wide". */
export function autoLabel(category: Category, fit: Record<string, number>, state: VariantState): string {
  const parts: string[] = [];
  if (state.closure === 'open') parts.push('Open');
  if (state.closure === 'closed' && category === 'jackets') parts.push('Closed');
  if (state.tuck === 'tucked') parts.push('Tucked');
  if (state.tuck === 'half') parts.push('Front tuck');
  if (state.cuffed) parts.push('Cuffed');
  if ((fit.length ?? 1) < 0.9) parts.push('Cropped');
  if ((fit.width ?? 1) > 1.12) parts.push('Wide');
  if ((fit.width ?? 1) < 0.9) parts.push('Slim');
  return parts.join(' · ') || 'Default';
}

export const BODY_POINTS: { key: import('./types').BodyPoint; label: string }[] = [
  { key: 'headL', label: 'Left side of your head (forehead height)' },
  { key: 'headR', label: 'Right side of your head (forehead height)' },
  { key: 'shoulderL', label: 'Left shoulder (where a seam would sit)' },
  { key: 'shoulderR', label: 'Right shoulder' },
  { key: 'waistL', label: 'Left side of your waist (where pants sit)' },
  { key: 'waistR', label: 'Right side of your waist' },
  { key: 'ankleL', label: 'Outer side of your left ankle' },
  { key: 'ankleR', label: 'Outer side of your right ankle' },
];

export const COLORS: { name: string; hex: string }[] = [
  { name: 'black', hex: '#1d1d1d' },
  { name: 'white', hex: '#f7f5f0' },
  { name: 'cream', hex: '#ede3cc' },
  { name: 'gray', hex: '#8d8d8d' },
  { name: 'tan', hex: '#c9a978' },
  { name: 'brown', hex: '#6e4a2f' },
  { name: 'olive', hex: '#6b6b3a' },
  { name: 'green', hex: '#3f7a4f' },
  { name: 'navy', hex: '#1f2c4c' },
  { name: 'blue', hex: '#3d6bb3' },
  { name: 'denim', hex: '#4a6584' },
  { name: 'red', hex: '#b23a32' },
  { name: 'burgundy', hex: '#6d2333' },
  { name: 'orange', hex: '#d27a32' },
  { name: 'yellow', hex: '#e0bb3c' },
  { name: 'pink', hex: '#e39bb0' },
  { name: 'purple', hex: '#6b4b8e' },
  { name: 'multi', hex: 'conic-gradient(#b23a32, #e0bb3c, #3f7a4f, #3d6bb3, #6b4b8e, #b23a32)' },
];
