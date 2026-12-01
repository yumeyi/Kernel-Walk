import { useId } from 'react';
import { delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { usePunctuation } from '@/i18n/I18nProvider';
import { PROCS, legalEvents, type PState, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const TONE: Record<PState, string> = {
  new: 'border-border bg-surface text-muted',
  ready: 'border-accent bg-accent/10',
  running: 'border-ok bg-ok/15',
  waiting: 'border-warn bg-warn/10',
  readySusp: 'border-dashed border-accent bg-accent/5',
  blockedSusp: 'border-dashed border-warn bg-warn/5',
  terminated: 'border-border bg-surface-2 text-muted',
};

const NODE_POS: Record<PState, { x: number; y: number; w: number; h: number }> = {
  new: { x: 18, y: 24, w: 96, h: 46 },
  ready: { x: 158, y: 24, w: 112, h: 46 },
  running: { x: 328, y: 24, w: 112, h: 46 },
  terminated: { x: 500, y: 24, w: 120, h: 46 },
  waiting: { x: 244, y: 112, w: 112, h: 46 },
  readySusp: { x: 74, y: 192, w: 192, h: 46 },
  blockedSusp: { x: 368, y: 192, w: 192, h: 46 },
};

const EDGES: readonly { from: PState; to: PState; d: string; label?: string }[] = [
  { from: 'new', to: 'ready', d: 'M 114 47 L 156 47', label: 'admit' },
  { from: 'ready', to: 'running', d: 'M 270 53 L 326 53', label: 'dispatch' },
  { from: 'running', to: 'ready', d: 'M 328 38 Q 299 16 272 38', label: 'irq' },
  { from: 'running', to: 'terminated', d: 'M 440 47 L 498 47', label: 'exit' },
  { from: 'running', to: 'waiting', d: 'M 378 70 L 326 111', label: 'wait' },
  { from: 'waiting', to: 'ready', d: 'M 274 112 L 222 71', label: 'done' },
  { from: 'ready', to: 'readySusp', d: 'M 186 70 L 170 190' },
  { from: 'readySusp', to: 'ready', d: 'M 200 192 L 216 72' },
  { from: 'waiting', to: 'blockedSusp', d: 'M 332 158 L 392 191' },
  { from: 'blockedSusp', to: 'waiting', d: 'M 418 192 L 350 156' },
  { from: 'blockedSusp', to: 'readySusp', d: 'M 368 215 L 268 215' },
];

export function Stage({
  state,
  prev,
  selected,
  t,
}: {
  state: State;
  /** The previous step's state, to outline (and name) the transition this step made. */
  prev?: State;
  selected: number;
  t: T;
}) {
  const running = state.states.findIndex((s) => s === 'running');
  const legal = legalEvents(state, selected);
  const { withColon, joinList } = usePunctuation();
  const arrowId = useId();
  const arrowActiveId = useId();

  const last = state.last;
  const movedFrom = last !== null && prev ? prev.states[last] : undefined;
  const movedTo = last !== null ? state.states[last] : undefined;
  const didMove = movedFrom !== undefined && movedTo !== undefined && movedFrom !== movedTo;
  const refusedMove = prev !== undefined && state.refused > prev.refused;

  return (
    <div className="flex flex-col gap-3 text-sm">
      <ScrollArea
        label={t('diagram.label')}
        minWidth={minWidthFor(638, 10)}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox="0 0 638 252"
          className="block h-auto w-full"
          role="img"
          aria-label={joinList(
            PROCS.map((p, i) => withColon(p) + t(`state.${state.states[i]!}` as StringKey)),
          )}
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--muted))" />
            </marker>
            <marker
              id={arrowActiveId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--accent))" />
            </marker>
          </defs>
          {EDGES.map((e, idx) => {
            const active = didMove && e.from === movedFrom && e.to === movedTo;
            return (
              <path
                key={idx}
                d={e.d}
                fill="none"
                stroke={active ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
                strokeWidth={active ? 2.5 : 1.5}
                markerEnd={`url(#${active ? arrowActiveId : arrowId})`}
              />
            );
          })}
          {(Object.keys(NODE_POS) as PState[]).map((st) => {
            const pos = NODE_POS[st];
            const here = PROCS.map((_, i) => (state.states[i] === st ? i : -1)).filter(
              (i) => i >= 0,
            );
            const hasLast = last !== null && state.states[last] === st;
            const errBox = refusedMove && hasLast;
            const stroke = errBox
              ? 'rgb(var(--err))'
              : st === 'running'
                ? 'rgb(var(--ok))'
                : st === 'ready' || st === 'readySusp'
                  ? 'rgb(var(--accent))'
                  : st === 'waiting' || st === 'blockedSusp'
                    ? 'rgb(var(--warn))'
                    : 'rgb(var(--border))';
            return (
              <g key={st}>
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={pos.w}
                  height={pos.h}
                  rx={8}
                  fill="rgb(var(--surface-2))"
                  stroke={stroke}
                  strokeWidth={hasLast ? 2.5 : 1.5}
                  strokeDasharray={
                    errBox || st === 'readySusp' || st === 'blockedSusp' ? '4 2' : undefined
                  }
                />
                <text
                  x={pos.x + pos.w / 2}
                  y={pos.y + 17}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={600}
                  fill="rgb(var(--text))"
                >
                  {t(`state.${st}` as StringKey)}
                </text>
                {here.map((pi, k) => {
                  const tx = pos.x + pos.w / 2 - ((here.length - 1) * 26) / 2 + k * 26;
                  return (
                    <g key={pi}>
                      <rect
                        x={tx - 11}
                        y={pos.y + 24}
                        width={22}
                        height={15}
                        rx={4}
                        fill={procFill(pi)}
                        stroke={pi === selected ? 'rgb(var(--text))' : 'none'}
                        strokeWidth={1.5}
                      />
                      <text
                        x={tx}
                        y={pos.y + 34.5}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={700}
                        fill={procInk(pi)}
                      >
                        {PROCS[pi]}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </ScrollArea>

      <div className="grid gap-2 sm:grid-cols-3">
        {PROCS.map((p, i) => {
          const was = prev?.states[i];
          const moved = was !== undefined && was !== state.states[i];
          return (
            <div
              key={p}
              className={`rounded-lg border-2 px-3 py-2 ${TONE[state.states[i]!]} ${state.last === i ? (refusedMove ? 'ring-2 ring-err' : 'ring-2 ring-accent') : ''}`}
            >
              <p className="m-0 flex items-center gap-2 font-semibold text-text">
                {/* Swatch instead of colored text: palette colors fail text contrast on one theme. */}
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {p}
                {i === selected && (
                  <span className="rounded-full border border-current px-1.5 text-[10px]">●</span>
                )}
              </p>
              <p className="m-0 text-base font-semibold text-text">
                <span className={delta(moved)}>{t(`state.${state.states[i]!}` as StringKey)}</span>
              </p>
              <p className="m-0 text-xs text-muted">
                {moved
                  ? t('state.was', { s: t(`state.${was}` as StringKey) })
                  : t(`state.${state.states[i]!}.d` as StringKey)}
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span
          className={`rounded-lg border-2 px-2 py-1 ${running >= 0 ? 'border-ok' : 'border-dashed border-border text-muted'}`}
        >
          {withColon(t('cpu.title'))}
          {running >= 0 ? PROCS[running] : t('cpu.idle')}
        </span>
        <span>
          {withColon(t('stat.accepted'))}
          <strong>{state.accepted}</strong>
        </span>
        <span>
          {withColon(t('stat.refused'))}
          <strong className="text-err">{state.refused}</strong>
        </span>
      </div>
      <DeltaLegend />
      <p className="m-0 text-xs">
        <strong>{withColon(t('legal.title', { proc: PROCS[selected]! }))}</strong>
        {legal.length === 0
          ? t('legal.none')
          : legal.map((e) => t(`event.${e}` as StringKey)).join(' · ')}
      </p>
    </div>
  );
}
