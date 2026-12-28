export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image ${src}`));
    img.src = src;
  });
}

export function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export interface SizedImage {
  dataUrl: string;
  width: number;
  height: number;
}

/** Downscales so the longest side is at most `max` px. */
export async function downscale(src: Blob | string, max: number, type = 'image/png', quality = 0.9): Promise<SizedImage> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return { dataUrl: c.toDataURL(type, quality), width: c.width, height: c.height };
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url);
  }
}

/** True if a noticeable share of the image is already see-through (background already removed). */
export async function hasTransparency(dataUrl: string): Promise<boolean> {
  const img = await loadImage(dataUrl);
  const c = document.createElement('canvas');
  const k = Math.min(1, 200 / Math.max(img.width, img.height));
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 200) clear++;
  return clear / (data.length / 4) > 0.02;
}

/** Crops away fully transparent borders (with a small margin). */
export async function trimTransparent(dataUrl: string, margin = 8): Promise<SizedImage> {
  const img = await loadImage(dataUrl);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { dataUrl, width: img.width, height: img.height };
  x0 = Math.max(0, x0 - margin);
  y0 = Math.max(0, y0 - margin);
  x1 = Math.min(c.width - 1, x1 + margin);
  y1 = Math.min(c.height - 1, y1 + margin);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { dataUrl: out.toDataURL('image/png'), width: out.width, height: out.height };
}

/**
 * Removes the background in the browser (free; the model downloads once, ~40 MB).
 * Loaded lazily so the rest of the app stays fast.
 */
export async function removeBackground(
  dataUrl: string,
  onProgress?: (fraction: number, label: string) => void,
): Promise<string> {
  const { removeBackground } = await import('@imgly/background-removal');
  const blob = await removeBackground(dataUrl, {
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      const label = key.startsWith('fetch') ? 'Downloading the cutout model (first time only)…' : 'Cutting out…';
      onProgress?.(total ? current / total : 0, label);
    },
  });
  return readAsDataUrl(blob);
}
