import type { ReactNode } from 'react';

/**
 * A selectable region inside an SVG diagram (explorer lessons). Keyboard accessible:
 * Tab to focus, Enter/Space to select. Draw the shapes as children.
 */
export function Hotspot({
  id,
  label,
  selected,
  dimmed,
  onSelect,
  children,
}: {
  id: string;
  label: string;
  selected: boolean;
  dimmed?: boolean;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      data-hotspot={id}
      className={`cursor-pointer outline-none transition-opacity [&:focus-visible>*:first-child]:stroke-[rgb(var(--accent))] [&:focus-visible>*:first-child]:[stroke-width:3] ${
        dimmed ? 'opacity-50' : ''
      }`}
      onClick={() => onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelect(id);
        }
      }}
    >
      {children}
    </g>
  );
}
