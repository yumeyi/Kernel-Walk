import { useId } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import {
  edges,
  findCycles,
  pName,
  rName,
  cycleSingleInstance,
  type RagState,
  type Verdict,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const W = 640;
const H = 300;
const PY = 62;
const RY = 238;
const PR = 24;
const RW = 74;
const RH = 46;

const px = (p: number, n: number) => (W / (n + 1)) * (p + 1);
const rx = (r: number, m: number) => (W / (m + 1)) * (r + 1);

export function GraphView({ state, t }: { state: RagState; t: T }) {
  const uid = useId();
  const g = state.graph;
  const n = g.processes;
  const m = g.instances.length;
  const cyc = findCycles(g);
  const es = edges(g);
  return (
    // ≥ 10 px text on a phone: the smallest label is 13 units (ARCHITECTURE §8, L-deadlocks-06)
    <ScrollArea label={t('g.label')} minWidth={minWidthFor(W, 13)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        role="img"
        aria-label={t('g.label')}
      >
        <defs>
          {(['muted', 'text', 'err'] as const).map((c) => (
            <marker
              key={c}
              id={`${uid}-${c}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" fill={`rgb(var(--${c}))`} />
            </marker>
          ))}
        </defs>
        {es.map((e) => {
          const pxv = px(e.p, n);
          const rxv = rx(e.r, m);
          // end points on the node borders
          const dx = rxv - pxv;
          const dy = RY - RH / 2 - (PY + PR);
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          // perpendicular offset so a request and an assignment between the same pair do not overlap
          const off = e.kind === 'request' ? 7 : -7;
          const ox = -uy * off;
          const oy = ux * off;
          const x1 = pxv + ux * PR + ox;
          const y1 = PY + uy * PR + oy;
          // the resource end sits exactly on the box's top edge, shifted sideways only
          const x2 = rxv + (e.kind === 'request' ? -7 : 7);
          const y2 = RY - RH / 2;
          const [sx, sy, ex, ey] = e.kind === 'request' ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
          const onCycle = cyc.onCycle.has(`${e.from}>${e.to}`);
          const faded = state.finished[e.p] === true;
          const color = onCycle ? 'err' : e.kind === 'request' ? 'muted' : 'text';
          return (
            <g key={`${e.kind}-${e.p}-${e.r}`} opacity={faded ? 0.18 : 1}>
              <line
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke={`rgb(var(--${color}))`}
                strokeWidth={onCycle ? 2.8 : 1.8}
                strokeDasharray={e.kind === 'request' ? '6 4' : undefined}
                markerEnd={`url(#${uid}-${color})`}
              />
              {e.count > 1 && (
                <text
                  x={(sx + ex) / 2 + 8}
                  y={(sy + ey) / 2}
                  fontSize={13}
                  fontWeight={700}
                  fill={`rgb(var(--${color}))`}
                >
                  ×{e.count}
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: n }, (_, p) => {
          const done = state.finished[p];
          const cur = state.current === p;
          const stuck = state.stuck.includes(p);
          return (
            <g key={p} opacity={done && !cur ? 0.35 : 1}>
              <circle
                cx={px(p, n)}
                cy={PY}
                r={PR}
                fill={procFill(p)}
                stroke={stuck ? 'rgb(var(--err))' : cur ? 'rgb(var(--text))' : 'rgb(var(--border))'}
                strokeWidth={stuck || cur ? 4 : 1.5}
              />
              <text
                x={px(p, n)}
                y={PY + 5}
                textAnchor="middle"
                fontSize={14}
                fontWeight={700}
                fill={procInk(p)}
              >
                {pName(p)}
                {done ? ' ✓' : ''}
              </text>
            </g>
          );
        })}
        {g.instances.map((inst, r) => {
          const free = state.available[r] ?? inst;
          const taken = inst - free;
          return (
            <g key={r}>
              <rect
                x={rx(r, m) - RW / 2}
                y={RY - RH / 2}
                width={RW}
                height={RH}
                rx={6}
                fill="rgb(var(--surface-2))"
                stroke="rgb(var(--border))"
                strokeWidth={1.5}
              />
              <text
                x={rx(r, m)}
                y={RY - 4}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                fill="rgb(var(--text))"
              >
                {rName(r)}
              </text>
              {Array.from({ length: inst }, (_, k) => (
                <circle
                  key={k}
                  cx={rx(r, m) + (k - (inst - 1) / 2) * 16}
                  cy={RY + 12}
                  r={5}
                  fill={k < taken ? 'rgb(var(--text))' : 'none'}
                  stroke="rgb(var(--text))"
                  strokeWidth={1.5}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </ScrollArea>
  );
}

const VERDICT_STYLE: Record<Verdict, string> = {
  'no-cycle': 'border-ok/50 bg-ok/10 text-ok',
  'cycle-safe': 'border-warn/60 bg-warn/10 text-warn',
  deadlock: 'border-err/50 bg-err/10 text-err',
};

export function VerdictPanel({ state, t }: { state: RagState; t: T }) {
  const cyc = findCycles(state.graph);
  const single = cycleSingleInstance(state.graph, cyc.cycles);
  // the verdict is revealed only on the last step, after the reduction has run
  const { withColon, joinList } = useI18n();
  const verdict = state.verdict;
  const explain =
    verdict === null
      ? 'verdict.explain.pending'
      : verdict === 'no-cycle'
        ? 'verdict.explain.no-cycle'
        : single
          ? 'verdict.explain.single'
          : 'verdict.explain.multi';
  return (
    <div className="flex flex-col gap-2">
      <p
        className={`m-0 rounded-lg border px-3 py-2 text-sm font-semibold ${
          verdict === null ? 'border-border bg-surface-2 text-text' : VERDICT_STYLE[verdict]
        }`}
      >
        {t(`verdict.${verdict ?? 'pending'}` as StringKey)}
        <span className="mt-0.5 block text-xs font-normal text-text">
          {t(explain as StringKey)}
        </span>
      </p>
      <p className="m-0 text-xs text-muted">
        {withColon(t('cycles.title'))}
        {cyc.cycles.length === 0 ? (
          <span className="text-text">{t('cycles.none')}</span>
        ) : (
          <span className="font-mono text-text">
            {cyc.cycles.map((c) => [...c, c[0]].join('→')).join(' · ')}
          </span>
        )}
      </p>
      <p className="m-0 text-xs text-muted">
        {withColon(t('order.title'))}
        {state.order.length === 0 ? (
          // at the verdict nobody will finish later: not "nobody yet" (L-U12-04)
          t(verdict !== null ? 'order.noneFinal' : 'order.none')
        ) : (
          <span className="text-text">{joinList(state.order.map(pName))}</span>
        )}
      </p>
    </div>
  );
}
