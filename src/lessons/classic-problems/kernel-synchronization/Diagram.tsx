import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Hotspot } from '@/components/Hotspot';
import { minWidthFor } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import type { Part } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const W = 640;
/** Narrow layout: two columns, the stages snake 1 → 2 ↓ 3 ← 4, so the 10.5-unit text stays ≥ 10 px on a phone. */
const W_NARROW = 340;
/** Smallest text in the diagram (viewBox units). */
const SMALLEST_FONT = 10.5;
/** The one-row layout needs this much room for its smallest text to stay ≥ 10 px. */
const WIDE_MIN_PX = minWidthFor(W, SMALLEST_FONT);

/**
 * Width of the box the diagram sits in. The stage beside the side panel is narrower than the
 * window, so a viewport breakpoint picked the one-row layout at 1024–1110 px with text below 10 px
 * (L-U11-07); the box decides instead.
 */
function useBoxWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
const GAP = 22;
const BOX_H = 112;
const TOP = 12;

interface Props {
  parts: Part[];
  mechLabel: string;
  selected: string | null;
  onSelect: (id: string) => void;
  t: T;
}

/** Four-stage flow: each stage is a keyboard-accessible box; arrows show the order. */
export function Diagram({ parts, mechLabel, selected, onSelect, t }: Props) {
  const { tl, withColon } = useI18n();
  const markerId = useId();
  const [box, boxWidth] = useBoxWidth();
  const wide = boxWidth >= WIDE_MIN_PX;
  const n = parts.length;
  const cols = wide ? n : 2;
  const rows = Math.ceil(n / cols);
  const vw = wide ? W : W_NARROW;
  const boxW = (vw - GAP * (cols + 1)) / cols;
  const H = TOP * 2 + rows * BOX_H + (rows - 1) * GAP;
  const at = (i: number) => {
    const row = Math.floor(i / cols);
    const c = i % cols;
    const col = row % 2 === 0 ? c : cols - 1 - c;
    return { x: GAP + col * (boxW + GAP), y: TOP + row * (BOX_H + GAP) };
  };
  const arrow = (i: number) => {
    const a = at(i - 1);
    const b = at(i);
    if (a.y === b.y) {
      const y = a.y + BOX_H / 2;
      return b.x > a.x
        ? { x1: a.x + boxW + 3, y1: y, x2: b.x - 3, y2: y }
        : { x1: a.x - 3, y1: y, x2: b.x + boxW + 3, y2: y };
    }
    const x = a.x + boxW / 2;
    return { x1: x, y1: a.y + BOX_H + 3, x2: x, y2: b.y - 3 };
  };

  return (
    <div ref={box}>
      <svg
        role="group"
        aria-label={t('diagram.label', { mech: mechLabel })}
        viewBox={`0 0 ${vw} ${H}`}
        className={`mx-auto block h-auto w-full font-sans ${wide ? '' : 'max-w-[420px]'}`}
      >
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="rgb(var(--muted))" />
          </marker>
        </defs>
        {parts.map((p, i) => {
          const { x, y } = at(i);
          const on = selected === p.id;
          const color = p.space === 'user' ? 'rgb(var(--accent))' : 'rgb(var(--warn))';
          return (
            <g key={p.id}>
              {i > 0 && (
                <line
                  {...arrow(i)}
                  stroke="rgb(var(--muted))"
                  strokeWidth={1.5}
                  markerEnd={`url(#${markerId})`}
                />
              )}
              <Hotspot
                id={p.id}
                label={
                  withColon(t('diagram.step', { n: i + 1 })) +
                  t('diagram.where', {
                    name: tl(p.name),
                    space: t(`space.${p.space}` as StringKey),
                  })
                }
                selected={on}
                dimmed={selected !== null && !on}
                onSelect={onSelect}
              >
                <rect
                  x={x}
                  y={y}
                  width={boxW}
                  height={BOX_H}
                  rx={8}
                  fill={color}
                  fillOpacity={on ? 0.35 : 0.14}
                  stroke={color}
                  strokeWidth={on ? 3 : 1.5}
                />
                <text
                  x={x + boxW / 2}
                  y={y + 22}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                >
                  {t('diagram.step', { n: i + 1 })} · {t(`space.${p.space}` as StringKey)}
                </text>
                <foreignObject x={x + 4} y={y + 30} width={boxW - 8} height={BOX_H - 34}>
                  <div className="flex h-full flex-col items-center justify-center gap-1 px-1 text-center">
                    <span className="text-[13px] font-semibold leading-tight text-text">
                      {tl(p.name)}
                    </span>
                    <span className="text-[10.5px] leading-tight text-muted [overflow-wrap:anywhere]">
                      {tl(p.sub)}
                    </span>
                  </div>
                </foreignObject>
              </Hotspot>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
