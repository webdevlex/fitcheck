import { useEffect, useMemo, useRef, useState } from 'react';
import { api, newId } from '../api';
import { allKnobs, autoLabel, CATEGORY, defaultFit, defaultState, type Knob } from '../categories';
import { generateVariant } from '../generate';
import { loadImage } from '../image';
import { layerFor, type Layer } from '../outfit';
import { layerOrder } from '../render/layers';
import { renderWarp } from '../render/warp';
import type { AnchorPair, Item, Me, Variant, VariantState } from '../types';
import { Figure } from './Figure';

interface Props {
  item: Item;
  me: Me;
  /** The rest of the current outfit, so you can judge proportions against it. */
  outfitLayers: Layer[];
  onSaved: (item: Item) => void;
  onWear: (item: Item, variantId: string) => void;
  onDone: () => void;
}

interface Preview {
  dataUrl: string;
  width: number;
  height: number;
  anchors: AnchorPair;
}

export function KnobEditor({ item, me, outfitLayers, onSaved, onWear, onDone }: Props) {
  const def = CATEGORY[item.category];
  const [selected, setSelected] = useState<string | null>(item.variants[0]?.id ?? null);
  const base = item.variants.find((v) => v.id === selected);
  const [fit, setFit] = useState<Record<string, number>>(() => ({ ...defaultFit(item.category), ...base?.fit }));
  const [state, setState] = useState<VariantState>(() => ({ ...defaultState(item.category), ...base?.state }));
  const [label, setLabel] = useState(base?.label ?? '');
  const [labelTouched, setLabelTouched] = useState(!!base);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const raf = useRef(0);

  useEffect(() => {
    loadImage(item.flatlay).then(setImg, (e) => setError(e.message));
  }, [item.flatlay]);

  // Re-render the 2D preview whenever a knob moves (once per frame at most).
  useEffect(() => {
    if (!img) return;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const { canvas, anchors } = renderWarp(img, item.anchors, item.category, fit, state);
      setPreview({ dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, anchors });
    });
    return () => cancelAnimationFrame(raf.current);
  }, [img, item.anchors, item.category, fit, state]);

  const effectiveLabel = labelTouched ? label : autoLabel(item.category, fit, state);

  const select = (v: Variant | null) => {
    setSelected(v?.id ?? null);
    if (v) {
      setFit({ ...defaultFit(item.category), ...v.fit });
      setState({ ...defaultState(item.category), ...v.state });
      setLabel(v.label);
      setLabelTouched(true);
    } else {
      setLabel('');
      setLabelTouched(false); // keep current knobs: "duplicate and change one thing"
    }
  };

  const save = async (asNew: boolean) => {
    setBusy(true);
    setError('');
    try {
      const id = asNew || !selected ? newId() : selected;
      const g = await generateVariant(item, fit, state);
      const updated = await api.saveVariant(
        item.id,
        { id, label: effectiveLabel.trim() || 'Default', fit, state, width: g.width, height: g.height, anchors: g.anchors, status: g.status },
        g.dataUrl,
      );
      onSaved(updated);
      setSelected(id);
      setLabel(effectiveLabel.trim() || 'Default');
      setLabelTouched(true);
      return updated;
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!selected || !confirm(`Delete the "${base?.label}" variation?`)) return;
    const updated = await api.deleteVariant(item.id, selected);
    onSaved(updated);
    select(updated.variants[0] ?? null);
  };

  const done = async () => {
    // Every item needs at least one variation to be wearable.
    if (!item.variants.length) {
      const updated = await save(true);
      if (!updated) return;
    }
    onDone();
  };

  const bodyLayers = useMemo(() => {
    const others = outfitLayers.filter(
      (l) => l.key !== item.id && (def.multi || l.category !== item.category),
    );
    if (!preview) return others;
    const mine = layerFor(item.id, item.category, { image: preview.dataUrl, ...preview, fit, state }, me);
    return layerOrder([...others, mine]);
  }, [outfitLayers, preview, fit, state, me, item.id, item.category, def.multi]);

  const visible = allKnobs(item.category).filter((k) => !k.showIf || k.showIf(state));
  const shapeKnobs = visible.filter((k) => !k.key.startsWith('nudge'));
  const posKnobs = visible.filter((k) => k.key.startsWith('nudge'));

  return (
    <div className="knob-editor">
      <div className="variant-bar">
        {item.variants.map((v) => (
          <button key={v.id} className={`variant-chip ${v.id === selected ? 'on' : ''}`} onClick={() => select(v)}>
            <img src={v.image} alt="" />
            {v.label}
          </button>
        ))}
        <button className={`variant-chip new ${selected === null ? 'on' : ''}`} onClick={() => select(null)}>
          + New variation
        </button>
      </div>

      <div className="editor-grid">
        <div className="preview-pane">
          <div className="pane-label">Flat lay, adjusted</div>
          <div className="flat-preview checker">{preview && <img src={preview.dataUrl} alt="2D preview" />}</div>
          <p className="muted small">Make it match the real thing: lay the item next to your screen and compare.</p>
        </div>
        <div className="preview-pane">
          <div className="pane-label">On you{outfitLayers.length ? ', with your current outfit' : ''}</div>
          <div className="body-preview">
            <Figure me={me} layers={bodyLayers} />
          </div>
        </div>
        <div className="knobs">
          <h3>Shape</h3>
          {shapeKnobs.map((k) => (
            <KnobControl key={k.key} knob={k} fit={fit} state={state} setFit={setFit} setState={setState} />
          ))}
          <h3>Position on you</h3>
          {posKnobs.map((k) => (
            <KnobControl key={k.key} knob={k} fit={fit} state={state} setFit={setFit} setState={setState} />
          ))}
          <label className="field">
            <span>Variation name</span>
            <input
              value={effectiveLabel}
              onChange={(e) => {
                setLabel(e.target.value);
                setLabelTouched(true);
              }}
              placeholder="e.g. Cuffed 1.5in"
            />
          </label>
          <div className="knob-actions">
            {selected && (
              <button className="btn primary" disabled={busy} onClick={() => save(false)}>
                Save changes
              </button>
            )}
            <button className={`btn ${selected ? '' : 'primary'}`} disabled={busy} onClick={() => save(true)}>
              {selected ? 'Save as new variation' : 'Save variation'}
            </button>
          </div>
          <p className="muted small">
            AI generation isn't connected yet, so the 2D preview is saved as the image. Your settings are kept, so every
            variation can be regenerated later.
          </p>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
      <div className="editor-foot">
        {selected && (
          <>
            <button className="btn" onClick={() => onWear(item, selected)}>
              Wear this
            </button>
            <button className="btn danger-text" onClick={remove}>
              Delete variation
            </button>
          </>
        )}
        <span className="spacer" />
        <button className="btn primary" disabled={busy} onClick={done}>
          Done
        </button>
      </div>
    </div>
  );
}

function KnobControl({
  knob,
  fit,
  state,
  setFit,
  setState,
}: {
  knob: Knob;
  fit: Record<string, number>;
  state: VariantState;
  setFit: (f: (prev: Record<string, number>) => Record<string, number>) => void;
  setState: (f: (prev: VariantState) => VariantState) => void;
}) {
  if (knob.kind === 'range') {
    const v = fit[knob.key] ?? knob.default;
    return (
      <label className="knob">
        <span className="knob-top">
          <span>{knob.label}</span>
          <button
            type="button"
            className="knob-value"
            title="Reset"
            onClick={(e) => {
              e.preventDefault();
              setFit((f) => ({ ...f, [knob.key]: knob.default }));
            }}
          >
            {knob.format ? knob.format(v) : v.toFixed(2)}
          </button>
        </span>
        <input
          type="range"
          min={knob.min}
          max={knob.max}
          step={knob.step}
          value={v}
          onChange={(e) => setFit((f) => ({ ...f, [knob.key]: Number(e.target.value) }))}
        />
      </label>
    );
  }
  if (knob.kind === 'toggle') {
    return (
      <label className="knob check">
        <input type="checkbox" checked={!!state[knob.key]} onChange={(e) => setState((s) => ({ ...s, [knob.key]: e.target.checked }))} />
        <span>{knob.label}</span>
      </label>
    );
  }
  const cur = (state[knob.key] as string | undefined) ?? knob.default;
  return (
    <div className="knob">
      <span className="knob-top">
        <span>{knob.label}</span>
      </span>
      <div className="segmented">
        {knob.options.map((o) => (
          <button key={o.value} type="button" className={cur === o.value ? 'on' : ''} onClick={() => setState((s) => ({ ...s, [knob.key]: o.value }))}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
