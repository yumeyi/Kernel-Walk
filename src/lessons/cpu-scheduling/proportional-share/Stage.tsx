import { useRef } from 'react';
import { GanttChart } from '@/components/GanttChart';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { usePunctuation } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import { STRIDE_NUMERATOR, passNum, type ShareProcState, type ShareState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** The pass value; on the step that advanced it, "before → after" so the minimum can be checked. */
function PassValue({ before, after }: { before: number; after: number }) {
  if (Math.abs(after - before) < 1e-9) {
    return <strong className="text-text">{passNum(after)}</strong>;
  }
  return (
    <>
      <span data-testid="pass-before">{passNum(before)}</span>
      {' → '}
      <strong className="text-text">{passNum(after)}</strong>
    </>
  );
}

function ShareBar({
  proc,
  isWinner,
  showStride,
  t,
}: {
  proc: ShareProcState;
  isWinner: boolean;
  showStride: boolean;
  t: T;
}) {
  const { withColon } = usePunctuation();
  const actPct = (proc.actualShare * 100).toFixed(1);
  const tgtPct = (proc.targetShare * 100).toFixed(1);
  return (
    <div
      className={`rounded-lg border px-2.5 py-2 text-xs ${
        isWinner ? 'border-accent bg-accent/10' : 'border-border bg-surface-2'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-mono font-semibold">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: procFill(proc.index) }}
          />
          {proc.id}
          <span className="font-sans font-normal text-muted">
            {t('stage.tickets', { n: proc.tickets })}
          </span>
        </span>
        {showStride && (
          <span className="tabular-nums text-muted">
            {withColon(t('stage.stride'))}
            {passNum(proc.stride)} · {withColon(t('stage.pass'))}
            <PassValue before={proc.passBefore} after={proc.pass} />
          </span>
        )}
      </div>
      <div className="relative mt-1.5 h-2.5 overflow-hidden rounded bg-surface">
        <div
          className="h-full rounded transition-[width] duration-200"
          style={{
            width: `${Math.min(100, proc.actualShare * 100)}%`,
            background: procFill(proc.index),
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 w-0.5 bg-text"
          style={{ left: `${Math.min(100, proc.targetShare * 100)}%` }}
        />
      </div>
      <p className="m-0 mt-1 text-[11px] tabular-nums text-muted">
        {t('stage.shareCompare', { act: actPct, tgt: tgtPct, n: proc.count })}
      </p>
    </div>
  );
}

export function Stage({
  state,
  onSeek,
  t,
}: {
  state: ShareState;
  onSeek: (time: number) => void;
  t: T;
}) {
  const name = (i: number) => state.procs[i]?.id ?? '?';
  const total = Math.max(state.totalTickets, 1);
  const { withColon } = usePunctuation();
  const box = useRef<HTMLDivElement>(null);
  // the chart scrolls on a phone: keep the current tick in view while stepping
  useScrollIntoView(box, '[data-current]', [state.time]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1">{t('stage.gantt')}</p>
        <ScrollArea ref={box} label={t('stage.gantt')} className="pb-1">
          <GanttChart
            segments={state.segments}
            total={state.totalTicks}
            current={state.done ? undefined : state.time}
            onSeek={onSeek}
            labelOf={name}
            title={t('stage.gantt')}
            csLabel={t('stage.cs')}
            idleLabel={t('stage.idle')}
          />
        </ScrollArea>
      </div>

      {state.mode === 'lottery' && (
        <div className="flex flex-col gap-2">
          <p className="label m-0">
            {state.winningTicket !== null
              ? t('stage.lotteryStrip', {
                  max: state.totalTickets - 1,
                  win: state.winningTicket,
                })
              : t('stage.lotteryDone', { max: state.totalTickets - 1 })}
          </p>
          <ScrollArea
            label={t('stage.lotteryDone', { max: state.totalTickets - 1 })}
            minWidth={minWidthFor(560, 10)}
          >
            <svg
              role="img"
              aria-label={t('stage.lotteryDone', { max: state.totalTickets - 1 })}
              viewBox="0 0 560 58"
              className="block h-auto w-full font-mono"
            >
              {state.procs.map((p) => {
                const x = 8 + (p.ticketLo / total) * 544;
                const w = Math.max(2, (p.tickets / total) * 544);
                const selected = state.winner === p.index;
                return (
                  <g key={p.id}>
                    <rect
                      x={x}
                      y={18}
                      width={w}
                      height={26}
                      fill={procFill(p.index)}
                      stroke={selected ? 'rgb(var(--text))' : 'rgb(var(--surface))'}
                      strokeWidth={selected ? 2.5 : 1}
                      rx={3}
                    />
                    <title>{`${p.id} [${p.ticketLo}..${p.ticketHi}]`}</title>
                    {w >= 32 && (
                      <text
                        x={x + w / 2}
                        y={35}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={600}
                        fill={procInk(p.index)}
                      >
                        {p.id}
                      </text>
                    )}
                    {w >= 54 && (
                      <text
                        x={x + w / 2}
                        y={54}
                        textAnchor="middle"
                        fontSize={10}
                        fill="rgb(var(--muted))"
                      >
                        {p.ticketLo}–{p.ticketHi}
                      </text>
                    )}
                  </g>
                );
              })}
              {state.winningTicket !== null && (
                <g>
                  <line
                    x1={8 + ((state.winningTicket + 0.5) / total) * 544}
                    x2={8 + ((state.winningTicket + 0.5) / total) * 544}
                    y1={4}
                    y2={46}
                    stroke="rgb(var(--text))"
                    strokeWidth={2}
                  />
                  <polygon
                    points={`${8 + ((state.winningTicket + 0.5) / total) * 544 - 5},4 ${8 + ((state.winningTicket + 0.5) / total) * 544 + 5},4 ${8 + ((state.winningTicket + 0.5) / total) * 544},12`}
                    fill="rgb(var(--text))"
                  />
                </g>
              )}
            </svg>
          </ScrollArea>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.procs.map((p) => (
              <ShareBar
                key={p.id}
                proc={p}
                isWinner={state.winner === p.index}
                showStride={false}
                t={t}
              />
            ))}
          </div>
        </div>
      )}

      {state.mode === 'stride' && (
        <div className="flex flex-col gap-2">
          <p className="label m-0">{t('stage.strideTitle', { num: STRIDE_NUMERATOR })}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.procs.map((p) => (
              <ShareBar key={p.id} proc={p} isWinner={state.winner === p.index} showStride t={t} />
            ))}
          </div>
        </div>
      )}

      {state.mode === 'fair-share' && (
        <div className="flex flex-col gap-2">
          <p className="label m-0">{t('stage.fairTitle')}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {state.groups.map((g) => {
              const members = state.procs.filter((p) => p.group === g.id);
              const gWinner = state.winnerGroup === g.id;
              return (
                <div
                  key={g.id}
                  className={`flex flex-col gap-2 rounded-lg border p-2.5 ${
                    gWinner ? 'border-accent bg-accent/5' : 'border-border'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <strong className="font-semibold">
                      {g.active
                        ? t('stage.groupLabel', {
                            g: g.id,
                            w: g.weight,
                            s: passNum(g.stride),
                          })
                        : t('stage.groupInactive', { g: g.id })}
                    </strong>
                    {g.active && (
                      <span className="tabular-nums text-muted">
                        {withColon(t('stage.pass'))}
                        <PassValue before={g.passBefore} after={g.pass} />
                      </span>
                    )}
                  </div>
                  {g.active && (
                    <p className="m-0 text-[11px] tabular-nums text-muted">
                      {t('stage.shareCompare', {
                        act: (g.actualShare * 100).toFixed(1),
                        tgt: (g.targetShare * 100).toFixed(1),
                        n: g.count,
                      })}
                    </p>
                  )}
                  <div className="flex flex-col gap-1.5">
                    {members.map((p) => (
                      <ShareBar
                        key={p.id}
                        proc={p}
                        isWinner={state.winner === p.index}
                        showStride
                        t={t}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
