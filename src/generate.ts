import { renderWarp } from './render/warp';
import { loadImage } from './image';
import type { AnchorPair, Item, VariantState } from './types';

export interface Generated {
  dataUrl: string;
  width: number;
  height: number;
  anchors: AnchorPair;
  status: 'preview' | 'generated';
}

/**
 * Turns a variation profile into the image used on the figure.
 *
 * STUB (phase 1/2): returns the 2D knob preview itself.
 * Phase 3: POST the flat lay, this preview, the profile and the body outline to
 * the server, which calls an image model and checks the result's outline still
 * matches the preview before accepting it.
 */
export async function generateVariant(
  item: Pick<Item, 'flatlay' | 'anchors' | 'category'>,
  fit: Record<string, number>,
  state: VariantState,
): Promise<Generated> {
  const img = await loadImage(item.flatlay);
  const { canvas, anchors } = renderWarp(img, item.anchors, item.category, fit, state);
  return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, anchors, status: 'preview' };
}
