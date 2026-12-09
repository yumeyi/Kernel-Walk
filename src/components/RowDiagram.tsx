import { Hotspot } from './Hotspot';
import { useMediaQuery } from './scrollLayout';

export interface RowItem {
  id: string;
  label: string;
  sub?: string;
  /** Color token used for the box. */
  tone?: 'accent' | 'ok' | 'warn' | 'muted';
  /** Indent level (0 or 1) to show nesting. */
  indent?: number;
}

const W = 640;
const ROW_H = 40;
const GAP = 8;

/** Below Tailwind's `sm` the 640-wide SVG would shrink its 11 px subtitles to ~6 px on a phone. */
const NARROW = '(max-width: 639.98px)';

const ariaLabel = (it: RowItem) => (it.sub ? `${it.label} — ${it.sub}` : it.label);

/**
 * Vertical stack of selectable boxes (explorer lessons): layers, on-disk structures, … On wide
 * screens an SVG; below `sm` the same boxes as HTML buttons whose subtitles wrap, so the text keeps
 * its size instead of scaling down with the diagram (ARCHITECTURE §8). Both expose the same group
 * label, button names, `aria-pressed` and `data-hotspot` ids.
 *
 * A `selected` id that is not one of `items` (a stale link, or a box of another view) counts as
 * no selection, so the boxes are not all dimmed with none picked (Fix16 C2).
 */
export function RowDiagram(props: {
  items: RowItem[];
  selected: string | null;
  onSelect: (id: string) => void;
  label: string;
}) {
  const narrow = useMediaQuery(NARROW);
  const selected = props.items.some((i) => i.id === props.selected) ? props.selected : null;
  return narrow ? (
    <StackedRows {...props} selected={selected} />
  ) : (
    <SvgRows {...props} selected={selected} />
  );
}

function StackedRows({
  items,
  selected,
  onSelect,
  label,
}: {
  items: RowItem[];
  selected: string | null;
  onSelect: (id: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2 py-1 font-sans">
      {items.map((it) => {
        const on = selected === it.id;
        const tone = `var(--${it.tone ?? 'accent'})`;
        return (
          <button
            key={it.id}
            type="button"
            aria-label={ariaLabel(it)}
            aria-pressed={on}
            data-hotspot={it.id}
            onClick={() => onSelect(it.id)}
            className={`block rounded-md border px-3 py-2 text-left outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-accent ${
              it.indent ? 'ml-6' : ''
            } ${selected !== null && !on ? 'opacity-50' : ''}`}
            style={{
              borderColor: `rgb(${tone})`,
              background: `rgb(${tone} / ${on ? 0.3 : 0.1})`,
              boxShadow: on ? `inset 0 0 0 2px rgb(${tone})` : undefined,
            }}
          >
            <span className="block text-sm font-semibold text-text">{it.label}</span>
            {it.sub && <span className="block text-xs leading-5 text-muted">{it.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}

function SvgRows({
  items,
  selected,
  onSelect,
  label,
}: {
  items: RowItem[];
  selected: string | null;
  onSelect: (id: string) => void;
  label: string;
}) {
  const H = items.length * (ROW_H + GAP) + GAP;
  return (
    <svg
      role="group"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full min-w-[22rem] font-sans"
    >
      {items.map((it, i) => {
        const y = GAP + i * (ROW_H + GAP);
        const x = 12 + (it.indent ?? 0) * 28;
        const on = selected === it.id;
        const color = `rgb(var(--${it.tone ?? 'accent'}))`;
        return (
          <Hotspot
            key={it.id}
            id={it.id}
            label={ariaLabel(it)}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={onSelect}
          >
            <rect
              x={x}
              y={y}
              width={W - x - 12}
              height={ROW_H}
              rx={6}
              fill={color}
              fillOpacity={on ? 0.3 : 0.1}
              stroke={color}
              strokeWidth={on ? 3 : 1.3}
            />
            <text
              x={x + 14}
              y={y + (it.sub ? 17 : 25)}
              fontSize={13}
              fontWeight={600}
              fill="rgb(var(--text))"
            >
              {it.label}
            </text>
            {it.sub && (
              <text x={x + 14} y={y + 32} fontSize={11} fill="rgb(var(--muted))">
                {it.sub}
              </text>
            )}
          </Hotspot>
        );
      })}
    </svg>
  );
}
