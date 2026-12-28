export type Category =
  | 'hats'
  | 'scarves'
  | 'jackets'
  | 'shirts'
  | 'pants'
  | 'shoes'
  | 'socks'
  | 'belts'
  | 'accessories';

export interface Pt {
  x: number;
  y: number;
}

/** Two attachment points, in the image's own pixel coordinates (left then right, as you look at it). */
export type AnchorPair = [Pt, Pt];

export type Closure = 'closed' | 'open';
export type Tuck = 'untucked' | 'tucked' | 'half';

export interface VariantState {
  closure?: Closure;
  tuck?: Tuck;
  cuffed?: boolean;
}

export interface Variant {
  id: string;
  label: string;
  /** Numeric knob values: width, length, sleeveLength, cuffHeight, nudgeX… */
  fit: Record<string, number>;
  /** Checkbox / choice knobs. */
  state: VariantState;
  /** URL of the generated image (for now: the rendered 2D preview). */
  image: string;
  width: number;
  height: number;
  /** Where the attachment points ended up in the rendered image. */
  anchors: AnchorPair;
  status: 'preview' | 'generated';
  updatedAt: number;
}

export interface Item {
  id: string;
  name: string;
  category: Category;
  colors: string[];
  era?: string;
  brand?: string;
  material?: string;
  tags: string[];
  /** URL of the background-removed flat lay photo. */
  flatlay: string;
  flatlayWidth: number;
  flatlayHeight: number;
  anchors: AnchorPair;
  variants: Variant[];
  createdAt: number;
}

export interface Pick {
  itemId: string;
  variantId: string;
}

export interface Outfit {
  id: string;
  name: string;
  picks: Pick[];
  isDefault?: boolean;
}

export type BodyPoint =
  | 'headL'
  | 'headR'
  | 'shoulderL'
  | 'shoulderR'
  | 'waistL'
  | 'waistR'
  | 'ankleL'
  | 'ankleR';

export interface Me {
  image: string;
  width: number;
  height: number;
  points: Record<BodyPoint, Pt>;
}

export interface ClosetState {
  items: Item[];
  outfits: Outfit[];
  me: Me | null;
}
