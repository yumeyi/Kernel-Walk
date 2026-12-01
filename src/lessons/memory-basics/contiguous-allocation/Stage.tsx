import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { useId, useRef } from 'react';
import { delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill, procInk } from '@/components/procColor';
import { holes, type MemState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const W = 640;
const H = 64;
/** Smallest label (12 units) stays ≥ 10 px on a phone; narrower than this the map scrolls (§8). */
const MIN_WIDTH = minWidthFor(W, 12);

/** Color index of an owner label: P1 → p1, P2 → p2 …; fillers (X…) are neutral. */
function ownerIndex(owner: string): number | null {
  const m = /^P(\d+)$/.exec(owner);
  return m ? (Number(m[1]) - 1) % 8 : null;
}

export function MemoryMap({
  state,
  pointer = false,
  t,
}: {
  state: MemState;
  /** Draw next fit's search pointer (the rover) below the map. */
  pointer?: boolean;
  t: T;
}) {
  const patternId = useId();
  const x = (a: number) => (a / state.total) * W;
  const px = x(state.pointer);
  const box = useRef<HTMLDivElement>(null);
  // On a phone the map scrolls: keep next fit's rover (or the block just changed) in view.
  useScrollIntoView(box, '[data-current]', [state.pointer, state.touched, pointer]);
  return (
    <ScrollArea ref={box} label={t('map.label', { total: state.total })} minWidth={MIN_WIDTH}>
      <svg
        viewBox={`0 0 ${W} ${H + (pointer ? 38 : 22)}`}
        className="block h-auto w-full"
        role="img"
        aria-label={t('map.label', { total: state.total })}
      >
        <defs>
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="rgb(var(--surface))" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgb(var(--border))" strokeWidth="3" />
          </pattern>
        </defs>
        {state.segments.map((s) => {
          const idx = s.owner ? ownerIndex(s.owner) : null;
          const w = x(s.size);
          const waste = s.owner ? s.size - s.requested : 0;
          const touched = state.touched === s.start;
          return (
            <g key={`${s.start}-${s.owner}`}>
              <rect
                x={x(s.start)}
                y={4}
                width={Math.max(w - 1, 1)}
                height={H - 8}
                rx={3}
                fill={
                  s.owner === null
                    ? `url(#${patternId})`
                    : idx !== null
                      ? procFill(idx)
                      : 'rgb(var(--muted))'
                }
                stroke={touched ? 'rgb(var(--text))' : 'rgb(var(--border))'}
                strokeWidth={touched ? 3 : 1}
              />
              {waste > 0 && (
                <rect
                  x={x(s.start + s.requested)}
                  y={4}
                  width={Math.max(x(waste) - 1, 1)}
                  height={H - 8}
                  rx={3}
                  fill="rgb(var(--err))"
                  fillOpacity={0.55}
                />
              )}
              {w > 26 && (
                <text
                  x={x(s.start) + w / 2}
                  y={H / 2 - 2}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  fill={
                    s.owner === null
                      ? 'rgb(var(--muted))'
                      : idx !== null
                        ? procInk(idx)
                        : 'rgb(var(--ink-on-dark))'
                  }
                >
                  {s.owner ?? t('map.hole')}
                </text>
              )}
              {w > 26 && (
                <text
                  x={x(s.start) + w / 2}
                  y={H / 2 + 13}
                  textAnchor="middle"
                  fontSize={12}
                  fill={
                    s.owner === null
                      ? 'rgb(var(--muted))'
                      : idx !== null
                        ? procInk(idx)
                        : 'rgb(var(--ink-on-dark))'
                  }
                >
                  {s.size}
                </text>
              )}
            </g>
          );
        })}
        <text x={0} y={H + 16} fontSize={12} fill="rgb(var(--muted))" className="font-mono">
          0
        </text>
        <text
          x={W}
          y={H + 16}
          fontSize={12}
          textAnchor="end"
          fill="rgb(var(--muted))"
          className="font-mono"
        >
          {state.total}
        </text>
        {pointer && (
          <g aria-hidden="true" data-current="">
            <line
              x1={px}
              x2={px}
              y1={2}
              y2={H + 4}
              stroke="rgb(var(--accent))"
              strokeWidth={2}
              strokeDasharray="3 2"
            />
            <path d={`M${px} ${H + 4} l-5 8 h10 z`} fill="rgb(var(--accent))" />
            <text
              x={Math.min(Math.max(px, 4), W - 4)}
              y={H + 33}
              fontSize={12}
              textAnchor={px < 90 ? 'start' : px > W - 90 ? 'end' : 'middle'}
              fill="rgb(var(--accent))"
            >
              {t('map.pointer', { at: state.pointer })}
            </text>
          </g>
        )}
      </svg>
    </ScrollArea>
  );
}

export function HoleList({ state, prev, t }: { state: MemState; prev?: MemState; t: T }) {
  const hs = holes(state.segments);
  const prevHs = prev ? holes(prev.segments) : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <div>
        <p className="label mb-1">{t('holes.title')}</p>
        {hs.length === 0 ? (
          <span className="text-xs text-muted">{t('holes.none')}</span>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
            {hs.map((h) => {
              const old = prevHs?.find((x) => x.start === h.start);
              const ch = prevHs !== undefined && old?.size !== h.size;
              return (
                <li key={h.start} className={`rounded bg-surface-2 px-1.5 py-0.5 ${delta(ch)}`}>
                  {t('holes.row', { size: h.size, start: h.start })}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <DeltaLegend />
    </div>
  );
}
