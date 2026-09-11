/*
 * Blueprint frame — a hairline-bordered panel with registration corner marks,
 * the recurring container motif in the reviewed design. The drawing layer
 * (SVG orrery, sky, minimap — Milestones B/C) mounts inside these frames.
 */
import type { CSSProperties, ReactNode } from 'react';

interface BlueprintProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Blueprint({ children, className, style }: BlueprintProps): JSX.Element {
  return (
    <div className={className ? `blueprint ${className}` : 'blueprint'} style={style}>
      <i className="corner tl" aria-hidden="true" />
      <i className="corner tr" aria-hidden="true" />
      <i className="corner bl" aria-hidden="true" />
      <i className="corner br" aria-hidden="true" />
      {children}
    </div>
  );
}
