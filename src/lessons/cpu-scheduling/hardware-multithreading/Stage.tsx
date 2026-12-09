import { useId, useRef, type KeyboardEvent } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { usePunctuation } from '@/i18n/I18nProvider';
import type { HmtState, OpKind, SlotEvent } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const COL_W = 28;
const SLOT_H = 26;
const GAP = 4;
const LEFT = 62;

export function Stage({
  state,
  totalCycles,
  ops,
  onSeek,
  t,
}: {
  state: HmtState;
  totalCycles: number;
  ops: readonly [readonly OpKind[], readonly OpKind[]];
  onSeek: (cycle: number) => void;
  t: T;
}) {
  const flushPat = useId();
  const { withColon } = usePunctuation();
  const box = useRef<HTMLDivElement>(null);
  // the timeline scrolls on a phone: keep the current cycle in view while stepping
  useScrollIntoView(box, '[data-current]', [state.cycle]);
  const cols = Math.max(totalCycles, 1);
  const width = LEFT + cols * COL_W + 12;
  const height = 16 + SLOT_H * 2 + GAP + 22;

  const drawSlot = (ev: SlotEvent, x: number, y: number, cycle: number, slotIdx: number) => {
    const key = `${cycle}-${slotIdx}`;
    const seekProps = {
      role: 'button' as const,
      tabIndex: 0,
      'aria-label': t('svg.slot', { c: cycle, s: slotIdx }),
      className: 'cursor-pointer outline-none',
      onClick: () => onSeek(cycle),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSeek(cycle);
        }
      },
    };

    if (ev.kind === 'issue') {
      return (
        <g key={key} {...seekProps}>
          <rect
            x={x + 1}
            y={y + 1}
            width={COL_W - 2}
            height={SLOT_H - 2}
            rx={4}
            fill={procFill(ev.thread)}
          />
          <text
            x={x + COL_W / 2}
            y={y + SLOT_H / 2 + 4}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={600}
            fill={procInk(ev.thread)}
          >
            {ev.op}
            {ev.thread}
          </text>
          <title>{`${withColon(t('svg.cycle', { c: cycle }))}H${ev.thread} ${ev.op}[${ev.opIndex}]`}</title>
        </g>
      );
    }
    if (ev.kind === 'flush') {
      return (
        <g key={key} {...seekProps}>
          <rect
            x={x + 1}
            y={y + 1}
            width={COL_W - 2}
            height={SLOT_H - 2}
            rx={4}
            fill={`url(#${flushPat})`}
            stroke="rgb(var(--warn))"
          />
          <title>{`${withColon(t('svg.cycle', { c: cycle }))}${t('stage.flush')}`}</title>
        </g>
      );
    }
    if (ev.kind === 'stall') {
      return (
        <g key={key} {...seekProps}>
          <rect
            x={x + 1}
            y={y + 1}
            width={COL_W - 2}
            height={SLOT_H - 2}
            rx={4}
            fill="rgb(var(--err) / 0.12)"
            stroke="rgb(var(--err) / 0.5)"
            strokeDasharray="3 2"
          />
          <text
            x={x + COL_W / 2}
            y={y + SLOT_H / 2 + 3.5}
            textAnchor="middle"
            fontSize={10}
            fill="rgb(var(--err))"
          >
            ·
          </text>
          <title>{`${withColon(t('svg.cycle', { c: cycle }))}${t('stage.stall')}`}</title>
        </g>
      );
    }
    return (
      <g key={key} {...seekProps}>
        <rect
          x={x + 1}
          y={y + 1}
          width={COL_W - 2}
          height={SLOT_H - 2}
          rx={4}
          fill="transparent"
          stroke="rgb(var(--border))"
          strokeDasharray="3 3"
          opacity={0.55}
        />
        <title>{`${withColon(t('svg.cycle', { c: cycle }))}${t('stage.empty')}`}</title>
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Two-level scheduling box: OS logical CPUs -> Physical core */}
      <div className="rounded-lg border border-border bg-surface-2 p-2.5">
        <p className="label m-0 mb-2">{t('stage.archTitle')}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {([0, 1] as const).map((h) => {
            const isActive = state.activeThread === h && !state.done;
            // stalled during this cycle (the narration's time), not after it (M-U07-01)
            const stalled = state.stallNow[h] > 0;
            return (
              <div
                key={h}
                className={`rounded-md border px-2.5 py-2 text-xs ${
                  stalled
                    ? 'border-err/60 bg-err/5'
                    : isActive || (state.mode === 'smt' && !state.done)
                      ? 'border-accent bg-surface'
                      : 'border-border bg-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: procFill(h) }}
                    />
                    {t('stage.threadStatus', {
                      h,
                      pc: state.pc[h],
                      len: ops[h].length,
                      stall: stalled ? t('stage.stallNote', { n: state.stallNow[h] }) : '',
                    })}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1 font-mono">
                  {ops[h].map((op, i) => {
                    const done = i < state.pc[h];
                    const next = i === state.pc[h];
                    return (
                      <span
                        key={i}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-semibold ${
                          done
                            ? 'bg-surface-2 text-muted line-through'
                            : next
                              ? 'border border-accent bg-accent/15 text-accent'
                              : op === 'M'
                                ? 'bg-warn/20 text-warn'
                                : 'bg-surface-2 text-text'
                        }`}
                      >
                        {op}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="m-0 mt-2 text-center text-[11px] text-muted">
          {state.mode === 'single' ? t('stage.osLayerSingle') : t('stage.osLayer')} ↓{' '}
          {t('stage.hwLayer')}
        </p>
      </div>

      {/* 2-slot pipeline timeline */}
      <div>
        <p className="label mb-1">{t('stage.timeline')}</p>
        <ScrollArea
          ref={box}
          label={t('stage.timeline')}
          className="rounded-lg border border-border bg-surface-2 p-2"
        >
          <svg
            role="group"
            aria-label={t('stage.timeline')}
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="block tabular-nums"
          >
            <defs>
              <pattern
                id={flushPat}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="6" height="6" fill="rgb(var(--surface-2))" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  stroke="rgb(var(--warn))"
                  strokeWidth="2"
                  opacity="0.7"
                />
              </pattern>
            </defs>

            <text x={8} y={10 + SLOT_H / 2 + 4} fontSize={10.5} fill="rgb(var(--muted))">
              {t('stage.slot0')}
            </text>
            <text
              x={8}
              y={10 + SLOT_H + GAP + SLOT_H / 2 + 4}
              fontSize={10.5}
              fill="rgb(var(--muted))"
            >
              {t('stage.slot1')}
            </text>

            {state.cycles.map((row) => {
              const x = LEFT + row.cycle * COL_W;
              return (
                <g key={row.cycle}>
                  {drawSlot(row.slots[0], x, 10, row.cycle, 0)}
                  {drawSlot(row.slots[1], x, 10 + SLOT_H + GAP, row.cycle, 1)}
                  <text
                    x={x + COL_W / 2}
                    y={10 + SLOT_H * 2 + GAP + 16}
                    textAnchor="middle"
                    fontSize={10}
                    fill="rgb(var(--muted))"
                  >
                    {row.cycle}
                  </text>
                </g>
              );
            })}

            {!state.done && state.cycle < cols && (
              <rect
                data-current=""
                x={LEFT + state.cycle * COL_W}
                y={7}
                width={COL_W}
                height={SLOT_H * 2 + GAP + 6}
                rx={4}
                fill="none"
                stroke="rgb(var(--text))"
                strokeWidth={2}
                pointerEvents="none"
              />
            )}
          </svg>
        </ScrollArea>
        {/* what each slot style means (S-cpu-scheduling-05); the SVG <title>s are hover-only */}
        <ul
          aria-label={t('legend.label')}
          className="m-0 mt-1.5 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-xs text-muted"
        >
          <li className="inline-flex items-center gap-1.5">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: procFill(0) }}
              />
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: procFill(1) }}
              />
            </span>
            {t('legend.issue')}
          </li>
          {state.mode === 'coarse' && (
            <li className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-3.5 rounded-sm border border-warn"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, rgb(var(--warn) / 0.7) 0 2px, rgb(var(--surface-2)) 2px 4px)',
                }}
              />
              {t('stage.flush')}
            </li>
          )}
          <li className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-err/50 bg-err/10"
            />
            {t('stage.stall')}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-border"
            />
            {t('stage.empty')}
          </li>
        </ul>
      </div>
    </div>
  );
}
