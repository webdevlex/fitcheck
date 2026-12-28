import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ClosetState, Item, Me, Outfit, Variant } from '../src/types.ts';

const PORT = Number(process.env.FITCHECK_PORT ?? 5174);
const DATA = path.resolve(process.env.FITCHECK_DATA ?? 'data');
const ITEMS = path.join(DATA, 'items');

const app = express();
app.use(express.json({ limit: '60mb' }));
app.use('/data', express.static(DATA, { maxAge: 0 }));

// ---------- helpers ----------

const SAFE_ID = /^[a-zA-Z0-9_-]{1,64}$/;

function safeId(id: unknown): string {
  if (typeof id !== 'string' || !SAFE_ID.test(id)) throw new HttpError(400, 'Invalid id');
  return id;
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as T;
  } catch (e: any) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
}

async function writeJson(file: string, value: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2));
  await fs.rename(tmp, file);
}

const EXT: Record<string, string> = { png: 'png', jpeg: 'jpg', jpg: 'jpg', webp: 'webp' };

/** Writes a data: URL to `<dir>/<base>.<ext>` and returns the public URL (cache-busted). */
async function writeImage(dataUrl: unknown, dir: string, base: string): Promise<string> {
  const m = typeof dataUrl === 'string' && /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/s.exec(dataUrl);
  if (!m) throw new HttpError(400, 'Expected an image data URL');
  const ext = EXT[m[1]];
  await fs.mkdir(dir, { recursive: true });
  // remove older copies with a different extension
  for (const e of new Set(Object.values(EXT))) {
    if (e !== ext) await fs.rm(path.join(dir, `${base}.${e}`), { force: true });
  }
  const file = path.join(dir, `${base}.${ext}`);
  await fs.writeFile(file, Buffer.from(m[2], 'base64'));
  const rel = path.relative(DATA, file).split(path.sep).join('/');
  return `/data/${rel}?v=${Date.now()}`;
}

const itemDir = (id: string) => path.join(ITEMS, safeId(id));
const itemFile = (id: string) => path.join(itemDir(id), 'item.json');

async function loadItem(id: string): Promise<Item> {
  const item = await readJson<Item | null>(itemFile(id), null);
  if (!item) throw new HttpError(404, 'Item not found');
  return item;
}

async function loadItems(): Promise<Item[]> {
  let dirs: string[] = [];
  try {
    dirs = await fs.readdir(ITEMS);
  } catch (e: any) {
    if (e.code !== 'ENOENT') throw e;
  }
  const items: Item[] = [];
  for (const d of dirs) {
    if (!SAFE_ID.test(d)) continue;
    const item = await readJson<Item | null>(path.join(ITEMS, d, 'item.json'), null);
    if (item) items.push(item);
  }
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

const META_KEYS = ['name', 'category', 'colors', 'era', 'brand', 'material', 'tags', 'anchors'] as const;

function pickMeta(body: any): Partial<Item> {
  const out: any = {};
  for (const k of META_KEYS) if (k in body) out[k] = body[k];
  return out;
}

type Handler = (req: Request, res: Response) => Promise<unknown>;
const route = (fn: Handler) => (req: Request, res: Response) => {
  fn(req, res)
    .then((v) => res.json(v ?? { ok: true }))
    .catch((e) => {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      res.status(status).json({ error: e.message });
    });
};

// ---------- routes ----------

app.get(
  '/api/state',
  route(async () => {
    const state: ClosetState = {
      items: await loadItems(),
      outfits: await readJson<Outfit[]>(path.join(DATA, 'outfits.json'), []),
      me: await readJson<Me | null>(path.join(DATA, 'me.json'), null),
    };
    return state;
  }),
);

app.post(
  '/api/items',
  route(async (req) => {
    const id = randomUUID();
    const dir = itemDir(id);
    const flatlay = await writeImage(req.body.flatlay, dir, 'flatlay');
    const item: Item = {
      name: 'Untitled',
      category: 'shirts',
      colors: [],
      tags: [],
      anchors: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      ...pickMeta(req.body),
      id,
      flatlay,
      flatlayWidth: Number(req.body.flatlayWidth) || 0,
      flatlayHeight: Number(req.body.flatlayHeight) || 0,
      variants: [],
      createdAt: Date.now(),
    };
    await writeJson(itemFile(id), item);
    return item;
  }),
);

app.put(
  '/api/items/:id',
  route(async (req) => {
    const item = { ...(await loadItem(req.params.id as string)), ...pickMeta(req.body) };
    await writeJson(itemFile(item.id), item);
    return item;
  }),
);

app.delete(
  '/api/items/:id',
  route(async (req) => {
    await fs.rm(itemDir(req.params.id as string), { recursive: true, force: true });
  }),
);

/** Create or update a variation; body = { variant, image (data URL) }. */
async function upsertVariant(req: Request) {
  const item = await loadItem(req.params.id as string);
  const v = req.body.variant as Variant;
  const vid = safeId(req.params.vid ?? v?.id ?? randomUUID());
  const image = await writeImage(req.body.image, path.join(itemDir(item.id), 'variants'), vid);
  const variant: Variant = {
    ...v,
    label: v?.label || 'Default',
    fit: v?.fit ?? {},
    state: v?.state ?? {},
    status: v?.status ?? 'preview',
    id: vid,
    image,
    updatedAt: Date.now(),
  };
  const i = item.variants.findIndex((x) => x.id === vid);
  if (i >= 0) item.variants[i] = variant;
  else item.variants.push(variant);
  await writeJson(itemFile(item.id), item);
  return item;
}

app.post('/api/items/:id/variants', route(upsertVariant));
app.put('/api/items/:id/variants/:vid', route(upsertVariant));

app.delete(
  '/api/items/:id/variants/:vid',
  route(async (req) => {
    const item = await loadItem(req.params.id as string);
    const vid = safeId(req.params.vid);
    item.variants = item.variants.filter((v) => v.id !== vid);
    await writeJson(itemFile(item.id), item);
    for (const ext of new Set(Object.values(EXT))) {
      await fs.rm(path.join(itemDir(item.id), 'variants', `${vid}.${ext}`), { force: true });
    }
    return item;
  }),
);

app.get(
  '/api/outfits',
  route(async () => readJson<Outfit[]>(path.join(DATA, 'outfits.json'), [])),
);

app.put(
  '/api/outfits',
  route(async (req) => {
    if (!Array.isArray(req.body)) throw new HttpError(400, 'Expected an array of outfits');
    await writeJson(path.join(DATA, 'outfits.json'), req.body);
    return req.body;
  }),
);

/** body = { image?: data URL, width, height, points } */
app.put(
  '/api/me',
  route(async (req) => {
    const prev = await readJson<Me | null>(path.join(DATA, 'me.json'), null);
    const image = req.body.image ? await writeImage(req.body.image, DATA, 'me') : prev?.image;
    if (!image) throw new HttpError(400, 'A photo is required');
    const me: Me = {
      image,
      width: Number(req.body.width ?? prev?.width),
      height: Number(req.body.height ?? prev?.height),
      points: req.body.points ?? prev?.points,
    };
    await writeJson(path.join(DATA, 'me.json'), me);
    return me;
  }),
);

app.listen(PORT, '127.0.0.1', () => {
  console.log(`fitcheck server on http://localhost:${PORT} (data: ${DATA})`);
});
