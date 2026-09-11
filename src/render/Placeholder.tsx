/*
 * Placeholder for a visualization or data region not yet implemented in the
 * current milestone. Every placeholder names the milestone that will fill it,
 * so the shell never presents an empty or fake panel as a working feature.
 */
import type { CSSProperties } from 'react';

interface PlaceholderProps {
  kicker: string;
  title: string;
  note: string;
  minHeight?: number | string;
  style?: CSSProperties;
}

export function Placeholder({
  kicker,
  title,
  note,
  minHeight = 240,
  style,
}: PlaceholderProps): JSX.Element {
  return (
    <div className="placeholder" style={{ minHeight, ...style }} role="note">
      <span className="placeholder-kicker">{kicker}</span>
      <span className="placeholder-title">{title}</span>
      <span className="placeholder-note">{note}</span>
    </div>
  );
}
