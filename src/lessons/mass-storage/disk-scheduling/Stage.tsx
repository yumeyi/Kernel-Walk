import { useMediaQuery } from '@/components/scrollLayout';
import type { DiskState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Wide and phone layouts. The chart's horizontal axis is the whole disk, so instead of scrolling
 * (half the path out of view) a phone gets a narrower viewBox with larger text: about 1:1 on a
 * 352 px stage, so every label stays at 10 px or more (ARCHITECTURE §8).
 */
const WIDE = { w: 640, axisFont: 9.5, font: 10, gap: 18 };
const NARROW = { w: 340, axisFont: 11, font: 11, gap: 22 };
const PAD_X = 20;
const TOP = 40;
const ROW = 22;

/** Head path: horizontal axis = cylinder, one row per step (time flows downward). */
export function DiskChart({
  state,
  cylinders,
  requests,
  t,
}: {
  state: DiskState;
  cylinders: number;
  /** All requests of the run, to draw their markers on the axis. */
  requests: readonly number[];
  t: T;
}) {
  const L = useMediaQuery('(max-width: 639px)') ? NARROW : WIDE;
  const W = L.w;
  const span = Math.max(cylinders - 1, 1);
  const x = (c: number) => PAD_X + (c / span) * (W - PAD_X * 2);
  // room below the legend for descenders (g, y): Fix16 L-U00-V-01
  const H = TOP + Math.max(state.path.length, 2) * ROW + 16;
  const points = state.path.map((c, i) => `${x(c)},${TOP + i * ROW}`).join(' ');
  const servedCount = new Map<number, number>();
  for (const c of state.served) servedCount.set(c, (servedCount.get(c) ?? 0) + 1);
  // Mark each request on the axis; duplicates of a cylinder are served one at a time.
  const seen = new Map<number, number>();
  // One label per cylinder; neighbours closer than a label's width go to a second row, and a label
  // that fits in neither row is left out (the request chips below list every value anyway).
  const labelRow = new Map<number, 0 | 1>();
  const lastX: [number, number] = [-Infinity, -Infinity];
  for (const c of [...new Set(requests)].sort((a, b) => a - b)) {
    const row = x(c) - lastX[0] >= L.gap ? 0 : x(c) - lastX[1] >= L.gap ? 1 : null;
    if (row === null) continue;
    labelRow.set(c, row);
    lastX[row] = x(c);
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={t('chart.label')}
    >
      <line x1={PAD_X} x2={W - PAD_X} y1={TOP - 12} y2={TOP - 12} stroke="rgb(var(--border))" />
      {requests.map((c, i) => {
        const n = (seen.get(c) ?? 0) + 1;
        seen.set(c, n);
        const served = (servedCount.get(c) ?? 0) >= n;
        return (
          <g key={i}>
            <circle
              cx={x(c)}
              cy={TOP - 12}
              r={4.5}
              fill={served ? 'rgb(var(--ok))' : 'rgb(var(--surface))'}
              stroke={served ? 'rgb(var(--ok))' : 'rgb(var(--warn))'}
              strokeWidth={2}
            />
            {n === 1 && labelRow.has(c) && (
              <text
                x={x(c)}
                y={TOP - (labelRow.get(c) === 1 ? 31 : 20)}
                textAnchor="middle"
                fontSize={L.axisFont}
                fill="rgb(var(--muted))"
                className="font-mono"
              >
                {c}
              </text>
            )}
          </g>
        );
      })}
      <polyline points={points} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} />
      {state.path.map((c, i) => {
        const last = i === state.path.length - 1;
        return (
          <g key={i}>
            <circle
              cx={x(c)}
              cy={TOP + i * ROW}
              r={last ? 5.5 : 3}
              fill={last ? 'rgb(var(--accent))' : 'rgb(var(--surface))'}
              stroke="rgb(var(--accent))"
              strokeWidth={2}
            />
            {(last || state.path.length <= 14) && (
              <text
                // near the right edge the label goes to the left of the point so it is not clipped
                x={x(c) > W - 48 ? x(c) - 8 : x(c) + 8}
                textAnchor={x(c) > W - 48 ? 'end' : 'start'}
                y={TOP + i * ROW + 4}
                fontSize={L.font}
                fill="rgb(var(--text))"
                className="font-mono"
              >
                {c}
              </text>
            )}
          </g>
        );
      })}
      {/* legend for the request markers on the axis */}
      <circle
        cx={PAD_X + 4}
        cy={H - 8.5}
        r={4}
        fill="rgb(var(--surface))"
        stroke="rgb(var(--warn))"
        strokeWidth={2}
      />
      <text x={PAD_X + 12} y={H - 5} fontSize={L.font} fill="rgb(var(--muted))">
        {t('chart.pending')}
      </text>
      <circle
        cx={PAD_X + 74}
        cy={H - 8.5}
        r={4}
        fill="rgb(var(--ok))"
        stroke="rgb(var(--ok))"
        strokeWidth={2}
      />
      <text x={PAD_X + 82} y={H - 5} fontSize={L.font} fill="rgb(var(--muted))">
        {t('chart.served')}
      </text>
      <text x={W - PAD_X} y={H - 5} textAnchor="end" fontSize={L.font} fill="rgb(var(--muted))">
        {t('chart.axis')} 0 … {cylinders - 1}
      </text>
    </svg>
  );
}

function Chips({ values, empty }: { values: readonly number[]; empty: string }) {
  return values.length === 0 ? (
    <span className="text-xs text-muted">{empty}</span>
  ) : (
    <ol className="m-0 flex list-none flex-wrap gap-1 p-0">
      {values.map((v, i) => (
        <li key={i} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">
          {v}
        </li>
      ))}
    </ol>
  );
}

export function QueueView({ state, t }: { state: DiskState; t: T }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div>
        <p className="label mb-1">{t('queue.pending')}</p>
        <Chips values={state.pending} empty={t('queue.none')} />
      </div>
      <div>
        <p className="label mb-1">{t('queue.served')}</p>
        <Chips values={state.served} empty={t('queue.none')} />
      </div>
    </div>
  );
}
