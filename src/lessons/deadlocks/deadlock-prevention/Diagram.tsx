import { useId } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { LOCKS, type Edge, type LockName } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const POS: Record<LockName, { x: number; y: number }> = {
  a: { x: 90, y: 55 },
  b: { x: 390, y: 55 },
  c: { x: 390, y: 195 },
  d: { x: 90, y: 195 },
};
const R = 26;

/** Lock-order graph: an arrow x → y means “some thread takes y while holding x”. */
export function LockGraph({ edges, cycle, t }: { edges: Edge[]; cycle: LockName[] | null; t: T }) {
  const uid = useId();
  const { joinList } = useI18n();
  const onCycle = (e: Edge) => {
    if (!cycle) return false;
    const i = cycle.indexOf(e.from);
    return i >= 0 && cycle[(i + 1) % cycle.length] === e.to;
  };
  /** How many earlier edges share edge i's from → to (they would draw on the same curve). */
  const sameBefore = (i: number) =>
    edges.slice(0, i).filter((o) => o.from === edges[i]!.from && o.to === edges[i]!.to).length;
  /**
   * Same-direction edges bow only 10 units apart at their labels, so their labels overlapped
   * (L-U12-03): the outermost curve carries one label naming every thread of the group.
   */
  const labelOf = (i: number): string | null => {
    const e = edges[i]!;
    const group = edges.filter((o) => o.from === e.from && o.to === e.to);
    if (sameBefore(i) !== group.length - 1) return null;
    return joinList(group.map((o) => `T${o.thread + 1}`));
  };
  return (
    <svg
      viewBox="0 0 480 250"
      className="mx-auto block h-auto w-full max-w-[460px]"
      role="img"
      aria-label={t('graph.label')}
    >
      <defs>
        {[0, 1, 2, 3].map((k) => (
          <marker
            key={k}
            id={`${uid}-m${k}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill={`rgb(var(--p${k + 1}))`} />
          </marker>
        ))}
      </defs>
      {edges.map((e, i) => {
        const p = POS[e.from];
        const q = POS[e.to];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const len = Math.hypot(dx, dy);
        const ux = dx / len;
        const uy = dy / len;
        // The perpendicular flips with the direction, so opposite edges bow apart; edges with the
        // same direction (two threads taking the same pair in the same order) bow further out.
        const bow = 26 + 20 * sameBefore(i);
        const mx = (p.x + q.x) / 2 - uy * bow;
        const my = (p.y + q.y) / 2 + ux * bow;
        const sx = p.x + ux * R;
        const sy = p.y + uy * R;
        const ex = q.x - ux * (R + 4);
        const ey = q.y - uy * (R + 4);
        const bad = onCycle(e);
        const label = labelOf(i);
        return (
          <g key={i}>
            <path
              d={`M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}`}
              fill="none"
              stroke={`rgb(var(--p${(e.thread % 4) + 1}))`}
              strokeWidth={bad ? 4 : 2}
              strokeDasharray={bad ? undefined : '6 3'}
              markerEnd={`url(#${uid}-m${e.thread % 4})`}
            />
            {label !== null && (
              <text
                x={(sx + 2 * mx + ex) / 4}
                y={(sy + 2 * my + ey) / 4 - 4}
                textAnchor="middle"
                // ≥ 10 px when the 480-unit graph shrinks to a phone's ~350 px (ARCHITECTURE §8)
                fontSize={14}
                fontWeight={600}
                fill="rgb(var(--text))"
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
      {LOCKS.map((l) => {
        const used = edges.some((e) => e.from === l || e.to === l);
        const bad = cycle?.includes(l);
        return (
          <g key={l} opacity={used ? 1 : 0.45}>
            <circle
              cx={POS[l].x}
              cy={POS[l].y}
              r={R}
              fill="rgb(var(--surface-2))"
              stroke={bad ? 'rgb(var(--err))' : 'rgb(var(--muted))'}
              strokeWidth={bad ? 4 : 2}
            />
            <text
              x={POS[l].x}
              y={POS[l].y + 5}
              textAnchor="middle"
              fontSize={16}
              fontWeight={700}
              fontFamily="var(--font-mono, monospace)"
              fill="rgb(var(--text))"
            >
              {l}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
