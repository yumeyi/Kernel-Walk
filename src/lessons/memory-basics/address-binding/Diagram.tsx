import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import { useMediaQuery } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { BOXES, BOX_NAMES, bind, type BoxId, type Mode } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const BOUND_AT: Record<Mode, BoxId> = { compile: 'object', load: 'memory', exec: 'cpu' };
// wide enough that the longest arrow label (“compile + link”, ~72 px) fits between two boxes
const W = 740;
const BW = 124;
const PAD = 4;
const BH = 96;
const GAP = (W - 2 * PAD - 4 * BW) / 3;
// Narrow screens: a 2×2 snake (source → object ↓ memory ← CPU) on a 340-unit viewBox, so the
// 11-unit labels stay ≥ 10 px on a phone without scrolling (ARCHITECTURE §8).
const W_NARROW = 340;
const GAP_NARROW = W_NARROW - 2 * PAD - 2 * BW;
const VGAP = 40;
const TOP = 22;
const SNAKE: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export function Diagram({
  mode,
  base,
  selected,
  onSelect,
  t,
}: {
  mode: Mode;
  base: number;
  selected: BoxId | null;
  onSelect: (id: BoxId) => void;
  t: T;
}) {
  const { tl, withColon } = useI18n();
  const marker = useId();
  const wide = useMediaQuery('(min-width: 1024px)');
  const vw = wide ? W : W_NARROW;
  const vh = wide ? 128 : TOP + 2 * BH + VGAP + 10;
  const at = (i: number) => {
    if (wide) return { x: PAD + i * (BW + GAP), y: TOP };
    const [col, row] = SNAKE[i]!;
    return { x: PAD + col * (BW + GAP_NARROW), y: TOP + row * (BH + VGAP) };
  };
  /** Arrow from box i to box i + 1, and where its label goes. */
  const link = (i: number) => {
    const a = at(i);
    const b = at(i + 1);
    if (a.y !== b.y) {
      const x = a.x + BW / 2;
      const y1 = a.y + BH;
      return {
        x1: x,
        y1: y1 + 2,
        x2: x,
        y2: b.y - 2,
        lx: x - 8,
        ly: y1 + VGAP / 2 + 4,
        anchor: 'end',
      };
    }
    const y = a.y + 48;
    const [l, r] = b.x > a.x ? [a.x + BW, b.x] : [a.x, b.x + BW];
    const dir = b.x > a.x ? 1 : -1;
    return {
      x1: l + 2 * dir,
      y1: y,
      x2: r - 2 * dir,
      y2: y,
      lx: (l + r) / 2,
      ly: y - 10,
      anchor: 'middle',
    };
  };
  const b = bind(mode, base);
  const arrows: StringKey[] = ['arrow.compile', 'arrow.load', 'arrow.run'];
  return (
    <svg
      viewBox={`0 0 ${vw} ${vh}`}
      role="group"
      aria-label={t('diagram.label')}
      className={`mx-auto block h-auto w-full font-sans ${wide ? '' : 'max-w-[420px]'}`}
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="rgb(var(--muted))" />
        </marker>
      </defs>
      {arrows.map((k, i) => {
        const { x1, y1, x2, y2, lx, ly, anchor } = link(i);
        return (
          <g key={k}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgb(var(--muted))"
              strokeWidth={1.5}
              markerEnd={`url(#${marker})`}
            />
            <text x={lx} y={ly} textAnchor={anchor} fontSize={11} fill="rgb(var(--muted))">
              {t(k)}
            </text>
          </g>
        );
      })}
      {BOXES.map((id, i) => {
        const { x, y } = at(i);
        const on = selected === id;
        const bound = BOUND_AT[mode] === id;
        const bad = id === 'cpu' && !b.ok;
        return (
          <Hotspot
            key={id}
            id={id}
            label={withColon(tl(BOX_NAMES[id])) + b.values[id]}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={(x) => onSelect(x as BoxId)}
          >
            <rect
              x={x}
              y={y}
              width={BW}
              height={BH}
              rx={8}
              fill="rgb(var(--surface))"
              stroke={on ? 'rgb(var(--accent))' : bad ? 'rgb(var(--err))' : 'rgb(var(--border))'}
              strokeWidth={on ? 3 : 1.5}
            />
            <rect
              x={x}
              y={y}
              width={BW}
              height={BH}
              rx={8}
              fill={bad ? 'rgb(var(--err))' : 'rgb(var(--accent))'}
              fillOpacity={on ? 0.2 : bound ? 0.14 : 0.05}
            />
            <text
              x={x + BW / 2}
              y={y + 22}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              fill="rgb(var(--text))"
            >
              {tl(BOX_NAMES[id])}
            </text>
            <text
              x={x + BW / 2}
              y={y + 60}
              textAnchor="middle"
              fontSize={12}
              fontFamily="'JetBrains Mono', monospace"
              fontWeight={600}
              fill={bad ? 'rgb(var(--err))' : 'rgb(var(--text))'}
            >
              {b.values[id]}
            </text>
            {bound && (
              <text
                x={x + BW / 2}
                y={y + 90}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="rgb(var(--accent))"
              >
                {t('diagram.bound')}
              </text>
            )}
          </Hotspot>
        );
      })}
    </svg>
  );
}
