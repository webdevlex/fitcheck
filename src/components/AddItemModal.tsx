import { useMemo, useState } from 'react';
import { api } from '../api';
import { CATEGORIES, CATEGORY, COLORS } from '../categories';
import { generateVariant } from '../generate';
import { downscale, hasTransparency, removeBackground, trimTransparent, type SizedImage } from '../image';
import type { Layer } from '../outfit';
import type { AnchorPair, Category, Item, Me, Pt } from '../types';
import { AnchorPicker } from './AnchorPicker';
import { KnobEditor } from './KnobEditor';
import { Modal } from './Modal';

const BODY_WORD: Record<string, string> = { headL: 'head', shoulderL: 'shoulders', waistL: 'waist', ankleL: 'ankles' };

type Step = 'photo' | 'details' | 'points' | 'variations';

interface Props {
  /** Existing item to edit, or undefined to add a new one. */
  item?: Item;
  initialCategory?: Category;
  allItems: Item[];
  me: Me;
  outfitLayers: Layer[];
  onChanged: (item: Item | null, removedId?: string) => void;
  onWear: (item: Item, variantId: string) => void;
  onClose: () => void;
}

export function AddItemModal({ item: existing, initialCategory, allItems, me, outfitLayers, onChanged, onWear, onClose }: Props) {
  const [item, setItem] = useState<Item | undefined>(existing);
  const editing = !!item;
  const [step, setStep] = useState<Step>(existing ? (existing.variants.length ? 'variations' : 'points') : 'photo');
  const [category, setCategory] = useState<Category>(existing?.category ?? initialCategory ?? 'shirts');
  const [original, setOriginal] = useState<SizedImage | null>(null);
  const [cutout, setCutout] = useState<SizedImage | null>(
    existing ? { dataUrl: existing.flatlay, width: existing.flatlayWidth, height: existing.flatlayHeight } : null,
  );
  const [progress, setProgress] = useState<{ f: number; label: string } | null>(null);
  const [name, setName] = useState(existing?.name ?? '');
  const [colors, setColors] = useState<string[]>(existing?.colors ?? []);
  const [era, setEra] = useState(existing?.era ?? '');
  const [brand, setBrand] = useState(existing?.brand ?? '');
  const [material, setMaterial] = useState(existing?.material ?? '');
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '));
  const [points, setPoints] = useState<Record<string, Pt | undefined>>(
    existing ? { a: existing.anchors[0], b: existing.anchors[1] } : {},
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const def = CATEGORY[category];
  const suggestions = useMemo(() => {
    const u = (xs: (string | undefined)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
    return {
      eras: u(allItems.map((i) => i.era)),
      brands: u(allItems.map((i) => i.brand)),
      materials: u(allItems.map((i) => i.material)),
    };
  }, [allItems]);

  const cutOut = async (src: SizedImage) => {
    setError('');
    setProgress({ f: 0, label: 'Starting…' });
    try {
      const png = await removeBackground(src.dataUrl, (f, label) => setProgress({ f, label }));
      setCutout(await trimTransparent(png));
    } catch (e: any) {
      setError(`Background removal failed (${e.message}). You can use the original photo instead.`);
    } finally {
      setProgress(null);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const img = await downscale(file, 1200, 'image/png');
    setOriginal(img);
    setCutout(null);
    setPoints({});
    setError('');
    setNote('');
    if (await hasTransparency(img.dataUrl)) {
      setCutout(await trimTransparent(img.dataUrl));
      setNote('This photo already has a see-through background, so it was used as is.');
      return;
    }
    await cutOut(img);
  };

  const meta = () => ({
    name: name.trim() || `Untitled ${def.singular}`,
    category,
    colors,
    era: era.trim() || undefined,
    brand: brand.trim() || undefined,
    material: material.trim() || undefined,
    tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
  });

  const anchors = (): AnchorPair | null => (points.a && points.b ? [points.a, points.b] : null);

  /** Creates the item (new) or saves details + points (edit). Re-renders variations if the points moved. */
  const commit = async () => {
    const a = anchors();
    if (!a || !cutout) return;
    setBusy(true);
    setError('');
    try {
      let saved: Item;
      if (!item) {
        saved = await api.createItem({ ...meta(), anchors: a }, cutout.dataUrl, cutout.width, cutout.height);
      } else {
        const moved = JSON.stringify(item.anchors) !== JSON.stringify(a);
        saved = await api.updateItem(item.id, { ...meta(), anchors: a });
        if (moved) {
          for (const v of saved.variants) {
            const g = await generateVariant(saved, v.fit, v.state);
            saved = await api.saveVariant(saved.id, { ...v, width: g.width, height: g.height, anchors: g.anchors }, g.dataUrl);
          }
        }
      }
      setItem(saved);
      onChanged(saved);
      setStep('variations');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!item || !confirm(`Delete "${item.name}" and all its variations?`)) return;
    await api.deleteItem(item.id);
    onChanged(null, item.id);
    onClose();
  };

  const steps: { id: Step; label: string; enabled: boolean }[] = [
    { id: 'photo', label: '1 · Photo', enabled: !editing },
    { id: 'details', label: '2 · Details', enabled: !!cutout },
    { id: 'points', label: '3 · Fit points', enabled: !!cutout },
    { id: 'variations', label: '4 · Variations', enabled: !!item },
  ];

  return (
    <Modal title={editing ? `Edit ${item!.name}` : `Add ${def.singular}`} onClose={onClose} wide={step === 'variations'}>
      <nav className="steps">
        {steps.map((s) => (
          <button key={s.id} className={`step ${s.id === step ? 'on' : ''}`} disabled={!s.enabled} onClick={() => setStep(s.id)}>
            {s.label}
          </button>
        ))}
        {editing && (
          <button className="btn danger-text push-right" onClick={del}>
            Delete item
          </button>
        )}
      </nav>

      {step === 'photo' && (
        <div className="step-body">
          <div className="field">
            <span>Category</span>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <button key={c.id} className={`chip ${c.id === category ? 'on' : ''}`} onClick={() => setCategory(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <label className="drop">
            <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} hidden />
            {cutout ? (
              <div className="drop-preview checker">
                <img src={cutout.dataUrl} alt="Cut out item" />
              </div>
            ) : original ? (
              <div className="drop-preview">
                <img src={original.dataUrl} alt="Original" />
              </div>
            ) : (
              <div className="drop-hint">
                <b>Choose a flat lay photo</b>
                <span className="muted">Lay it flat, shoot straight down, plain background if you can.</span>
              </div>
            )}
          </label>
          {progress && (
            <div className="progress">
              <div className="bar" style={{ width: `${Math.round(progress.f * 100)}%` }} />
              <span className="small">{progress.label}</span>
            </div>
          )}
          {note && <p className="muted small">{note}</p>}
          {error && <p className="error">{error}</p>}
          <div className="row">
            {original && !progress && (
              <>
                <button className="btn" onClick={() => { setNote(''); cutOut(original); }}>
                  {note ? 'Remove background anyway' : 'Retry cutout'}
                </button>
                <button className="btn" onClick={() => setCutout(original)}>
                  Use original photo
                </button>
              </>
            )}
            <span className="spacer" />
            <button className="btn primary" disabled={!cutout || !!progress} onClick={() => setStep('details')}>
              Next
            </button>
          </div>
        </div>
      )}

      {step === 'details' && (
        <div className="step-body">
          <label className="field">
            <span>Name</span>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. P43 HBT pants" />
          </label>
          <div className="field">
            <span>Colors</span>
            <div className="chips">
              {COLORS.map((c) => (
                <button
                  key={c.name}
                  className={`chip ${colors.includes(c.name) ? 'on' : ''}`}
                  onClick={() => setColors((cs) => (cs.includes(c.name) ? cs.filter((x) => x !== c.name) : [...cs, c.name]))}
                >
                  <span className="swatch" style={{ background: c.hex }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="field-row">
            <label className="field">
              <span>Era / decade</span>
              <input list="eras" value={era} onChange={(e) => setEra(e.target.value)} placeholder="1940s" />
              <datalist id="eras">{suggestions.eras.map((x) => <option key={x} value={x} />)}</datalist>
            </label>
            <label className="field">
              <span>Brand / maker</span>
              <input list="brands" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="US Army" />
              <datalist id="brands">{suggestions.brands.map((x) => <option key={x} value={x} />)}</datalist>
            </label>
            <label className="field">
              <span>Material</span>
              <input list="materials" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="HBT cotton" />
              <datalist id="materials">{suggestions.materials.map((x) => <option key={x} value={x} />)}</datalist>
            </label>
          </div>
          <label className="field">
            <span>Tags (comma separated)</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="military, workwear, summer" />
          </label>
          <div className="row">
            <span className="spacer" />
            {editing ? (
              <button className="btn primary" disabled={busy} onClick={commit}>
                Save details
              </button>
            ) : (
              <button className="btn primary" onClick={() => setStep('points')}>
                Next
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'points' && cutout && (
        <div className="step-body">
          <p className="muted">
            Tap the two spots that line up with your body. The app snaps them onto your {BODY_WORD[def.body[0]] ?? 'body'}, which sets the item's size and position.
          </p>
          <AnchorPicker
            src={cutout.dataUrl}
            width={cutout.width}
            height={cutout.height}
            checker
            points={[
              { key: 'a', label: def.anchorHint[0] },
              { key: 'b', label: def.anchorHint[1] },
            ]}
            value={points}
            onChange={setPoints}
          />
          {error && <p className="error">{error}</p>}
          <div className="row">
            <span className="spacer" />
            <button className="btn primary" disabled={!anchors() || busy} onClick={commit}>
              {busy ? 'Saving…' : editing ? 'Save points' : 'Next: adjust the fit'}
            </button>
          </div>
        </div>
      )}

      {step === 'variations' && item && (
        <KnobEditor
          key={item.id}
          item={item}
          me={me}
          outfitLayers={outfitLayers}
          onSaved={(i) => {
            setItem(i);
            onChanged(i);
          }}
          onWear={onWear}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}
