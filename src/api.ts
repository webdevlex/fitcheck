import type { AnchorPair, ClosetState, Item, Me, Outfit, Pt, Variant } from './types';

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `${method} ${url} failed (${res.status})`);
  return json as T;
}

export type ItemMeta = Pick<Item, 'name' | 'category' | 'colors' | 'tags'> &
  Partial<Pick<Item, 'era' | 'brand' | 'material'>> & { anchors?: AnchorPair };

export const api = {
  state: () => call<ClosetState>('GET', '/api/state'),
  createItem: (meta: ItemMeta, flatlay: string, flatlayWidth: number, flatlayHeight: number) =>
    call<Item>('POST', '/api/items', { ...meta, flatlay, flatlayWidth, flatlayHeight }),
  updateItem: (id: string, meta: Partial<ItemMeta>) => call<Item>('PUT', `/api/items/${id}`, meta),
  deleteItem: (id: string) => call<{ ok: true }>('DELETE', `/api/items/${id}`),
  saveVariant: (itemId: string, variant: Omit<Variant, 'image' | 'updatedAt'>, image: string) =>
    call<Item>('PUT', `/api/items/${itemId}/variants/${variant.id}`, { variant, image }),
  deleteVariant: (itemId: string, variantId: string) =>
    call<Item>('DELETE', `/api/items/${itemId}/variants/${variantId}`),
  saveOutfits: (outfits: Outfit[]) => call<Outfit[]>('PUT', '/api/outfits', outfits),
  saveMe: (data: { image?: string; width: number; height: number; points: Record<string, Pt> }) =>
    call<Me>('PUT', '/api/me', data),
};

export const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);
