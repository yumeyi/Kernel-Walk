import { useId, useRef } from 'react';
import type { Params } from '@/i18n/locales';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Params) => string;

const GAP = 56;
const ROW = 64;
const LEFT = 36;
const R = 7;

/** The space–time diagram and an accessible table. Renders `state` only. */
export function Stage({
  state,
  t,
  vectors,
  total,
}: {
  state: State;
  t: T;
  vectors: boolean;
  total: number;
}) {
  const arrow = useId();
  const width = LEFT + (total + 1) * GAP;
  const height = state.processes * ROW + 10;
  const x = (i: number) => LEFT + (i + 1) * GAP;
  const y = (p: number) => 30 + p * ROW;
  const pos = new Map(state.placed.map((e) => [e.id, e]));
  // Shrinks with the stage until its smallest text (11 px, or 10 px vectors) reaches 10 px, never
  // grows past its natural size, and scrolls beyond that keeping the current event in view.
  const box = useRef<HTMLDivElement>(null);
  useScrollIntoView(box, '[data-current]', [state.current]);
  return (
    <div className="flex flex-col gap-3">
      <ScrollArea ref={box} label={t('diagram.label')}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full"
          style={{ minWidth: minWidthFor(width, vectors ? 10 : 11), maxWidth: width }}
          role="img"
          aria-label={t('diagram.label')}
        >
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-accent" />
            </marker>
          </defs>
          {Array.from({ length: state.processes }, (_, p) => (
            <g key={p}>
              <line
                x1={LEFT - 8}
                x2={width - 8}
                y1={y(p)}
                y2={y(p)}
                className="stroke-border"
                strokeWidth={1.5}
              />
              <text x={4} y={y(p) + 4} className="fill-text text-[12px]" fontWeight={600}>
                {t('proc.label', { p: p + 1 })}
              </text>
            </g>
          ))}
          {state.placed
            .filter((e) => e.from)
            .map((e) => {
              const a = pos.get(e.from!)!;
              const x1 = x(a.index);
              const y1 = y(a.p);
              const x2 = x(e.index);
              const y2 = y(e.p);
              const len = Math.hypot(x2 - x1, y2 - y1) || 1;
              return (
                <line
                  key={e.id}
                  x1={x1 + ((x2 - x1) / len) * R}
                  y1={y1 + ((y2 - y1) / len) * R}
                  x2={x2 - ((x2 - x1) / len) * (R + 3)}
                  y2={y2 - ((y2 - y1) / len) * (R + 3)}
                  className="stroke-accent"
                  strokeWidth={1.8}
                  markerEnd={`url(#${arrow})`}
                />
              );
            })}
          {state.placed.map((e) => (
            <g key={e.id} data-current={e.id === state.current || undefined}>
              <circle
                cx={x(e.index)}
                cy={y(e.p)}
                r={R}
                className={
                  e.id === state.current ? 'fill-accent stroke-accent' : 'fill-surface stroke-text'
                }
                strokeWidth={2}
              />
              <text
                x={x(e.index)}
                y={y(e.p) - 12}
                textAnchor="middle"
                className="fill-text text-[11px]"
                fontWeight={600}
              >
                {e.id}
              </text>
              <text
                x={x(e.index)}
                y={y(e.p) + 22}
                textAnchor="middle"
                className="fill-text font-mono text-[11px]"
              >
                {e.L}
              </text>
              {vectors && (
                <text
                  x={x(e.index)}
                  y={y(e.p) + 34}
                  textAnchor="middle"
                  className="fill-muted font-mono text-[10px]"
                >
                  [{e.V.join(',')}]
                </text>
              )}
            </g>
          ))}
        </svg>
      </ScrollArea>
      {state.order && (
        <div className="text-xs">
          <p className="m-0">{t('order.label', { order: state.order })}</p>
          <p className="m-0 text-muted">
            {t('pairs.label', {
              conc: state.concurrentPairs ?? 0,
              misleading: state.misleadingPairs ?? 0,
            })}
          </p>
        </div>
      )}
      <ScrollArea label={t('table.caption')}>
        <table className="w-full border-collapse text-xs">
          <caption className="sr-only">{t('table.caption')}</caption>
          <thead>
            <tr className="text-left text-muted">
              {(
                [
                  'table.event',
                  'table.process',
                  'table.kind',
                  'table.lamport',
                  // the vector column follows the "Show vector clocks" box, like the labels
                  ...(vectors ? (['table.vector'] as const) : []),
                ] as const
              ).map((k) => (
                <th key={k} scope="col" className="px-2 py-1 font-medium">
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {state.placed.map((e) => (
              <tr
                key={e.id}
                className={`border-t border-border/60 ${e.id === state.current ? 'bg-accent/10' : ''}`}
              >
                <th scope="row" className="px-2 py-1 text-left font-semibold">
                  {e.id}
                </th>
                <td className="px-2 py-1">P{e.p + 1}</td>
                <td className="px-2 py-1">{t(`kind.${e.kind}` as StringKey)}</td>
                <td className="px-2 py-1 font-mono">{e.L}</td>
                {vectors && (
                  // i18n-ok: a vector timestamp is a tuple
                  <td className="px-2 py-1 font-mono">[{e.V.join(', ')}]</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
    </div>
  );
}
