import { useState, type MouseEvent } from 'react';
import type { Pt } from '../types';

interface Props {
  src: string;
  width: number;
  height: number;
  points: { key: string; label: string }[];
  value: Record<string, Pt | undefined>;
  onChange: (v: Record<string, Pt | undefined>) => void;
  checker?: boolean;
}

/** Click the photo to place each point in turn; click a point in the list to re-place it. */
export function AnchorPicker({ src, width, height, points, value, onChange, checker }: Props) {
  const firstMissing = points.findIndex((p) => !value[p.key]);
  const [chosen, setChosen] = useState<number | null>(null);
  const active = chosen ?? (firstMissing >= 0 ? firstMissing : -1);

  const place = (e: MouseEvent<HTMLDivElement>) => {
    if (active < 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const pt = { x: ((e.clientX - r.left) / r.width) * width, y: ((e.clientY - r.top) / r.height) * height };
    onChange({ ...value, [points[active].key]: pt });
    setChosen(null);
  };

  return (
    <div className="anchor-picker">
      <ol className="anchor-list">
        {points.map((p, i) => (
          <li key={p.key}>
            <button className={`anchor-item ${i === active ? 'active' : ''} ${value[p.key] ? 'done' : ''}`} onClick={() => setChosen(i)}>
              <span className="anchor-num">{i + 1}</span>
              <span>{p.label}</span>
              {value[p.key] && <span className="tick">✓</span>}
            </button>
          </li>
        ))}
        <li className="muted small anchor-help">
          {active >= 0 ? (
            <>Click the photo to place <b>point {active + 1}</b>. "Left" and "right" mean as you look at the photo.</>
          ) : (
            <>All set. Click a point above to move it.</>
          )}
        </li>
      </ol>
      <div className="anchor-stage">
        <div className={`anchor-img ${checker ? 'checker' : ''} ${active >= 0 ? 'placing' : ''}`} onClick={place} style={{ aspectRatio: `${width} / ${height}`, width: `min(100%, calc(62vh * ${width / height}))` }}>
          <img src={src} alt="" draggable={false} />
          {points.map((p, i) => {
            const v = value[p.key];
            return v ? (
              <span
                key={p.key}
                className={`marker ${i === active ? 'active' : ''}`}
                style={{ left: `${(v.x / width) * 100}%`, top: `${(v.y / height) * 100}%` }}
              >
                {i + 1}
              </span>
            ) : null;
          })}
        </div>
      </div>
    </div>
  );
}
