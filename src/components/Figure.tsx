import type { Layer } from '../outfit';
import type { Me } from '../types';

export function Figure({ me, layers, className }: { me: Me; layers: Layer[]; className?: string }) {
  return (
    <svg
      className={className ?? 'figure'}
      viewBox={`0 0 ${me.width} ${me.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Outfit preview"
    >
      <image href={me.image} x={0} y={0} width={me.width} height={me.height} />
      {layers.map((l) => (
        <image key={l.key} href={l.href} x={l.x} y={l.y} width={l.w} height={l.h} preserveAspectRatio="none" />
      ))}
    </svg>
  );
}
