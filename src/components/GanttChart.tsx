import { useId, type KeyboardEvent } from 'react';
import { usePunctuation } from '@/i18n/I18nProvider';
import { procFill, procInk } from './procColor';

export interface GanttSegment {
  kind: 'run' | 'cs' | 'idle';
  proc: number | null;
  start: number;
  end: number;
}

interface GanttChartProps {
  segments: readonly GanttSegment[];
  /** Total time span drawn (the axis length). */
  total: number;
  labelOf: (proc: number) => string;
  /** Time unit to outline as "now". */
  current?: number;
  /** Optional click-to-seek handler; receives the clicked time unit. */
  onSeek?: (time: number) => void;
  title: string;
  csLabel: string;
  idleLabel: string;
}

const UNIT = 28;
const H = 34;
const TOP = 6;
const MIN_TICK_PX = 26;

/**
 * Gantt chart of CPU segments. Width grows with time; the parent scrolls it in a `ScrollArea`
 * and keeps the "now" cell (`[data-current]`) visible with `useScrollIntoView`.
 */
export function GanttChart({
  segments,
  total,
  labelOf,
  current,
  onSeek,
  title,
  csLabel,
  idleLabel,
}: GanttChartProps) {
  const { withColon, joinList } = usePunctuation();
  const patternId = useId();
  const span = Math.max(total, 1);
  const width = span * UNIT + 16;
  const ticks = new Set<number>([0]);
  for (const s of segments) {
    ticks.add(s.start);
    ticks.add(s.end);
  }
  const sortedTicks = [...ticks].sort((a, b) => a - b);
  // Suppress overlapping tick labels on dense timelines (e.g. 3-digit timestamps 1 unit apart).
  const labeledTicks = new Set<number>();
  let lastLabelX = -Infinity;
  for (let i = 0; i < sortedTicks.length; i++) {
    const t = sortedTicks[i]!;
    const tx = 8 + t * UNIT;
    const isLast = i === sortedTicks.length - 1;
    const needed = Math.max(MIN_TICK_PX, String(t).length * 8 + 8);
    if (i === 0 || isLast || tx - lastLabelX >= needed) {
      if (isLast && labeledTicks.size > 0 && tx - lastLabelX < needed) {
        // Prefer keeping the final endpoint label cleanly spaced over the penultimate tick.
        const prev = sortedTicks[i - 1];
        if (prev !== undefined && prev !== 0) labeledTicks.delete(prev);
      }
      labeledTicks.add(t);
      lastLabelX = tx;
    }
  }
  const desc = joinList(
    segments.map(
      (s) =>
        `${s.kind === 'run' ? labelOf(s.proc!) : s.kind === 'cs' ? csLabel : idleLabel} ${s.start}–${s.end}`,
    ),
  );

  const interactiveProps = (s: GanttSegment, label: string) =>
    onSeek
      ? {
          role: 'button' as const,
          tabIndex: 0,
          'aria-label': `${label} ${s.start}–${s.end}`,
          className: 'cursor-pointer outline-none focus-visible:opacity-80',
          onClick: () => onSeek(s.start),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onSeek(s.start);
            }
          },
        }
      : {};

  return (
    <svg
      role={onSeek ? 'group' : 'img'}
      aria-label={withColon(title) + desc}
      width={width}
      height={TOP + H + 22}
      viewBox={`0 0 ${width} ${TOP + H + 22}`}
      className="block font-mono"
    >
      <defs>
        <pattern
          id={patternId}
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
            stroke="rgb(var(--muted))"
            strokeWidth="2"
            opacity="0.5"
          />
        </pattern>
      </defs>
      <rect
        x={8}
        y={TOP}
        width={span * UNIT}
        height={H}
        rx={4}
        fill="rgb(var(--surface-2))"
        opacity={0.6}
      />
      {segments.map((s, i) => {
        const x = 8 + s.start * UNIT;
        const w = (s.end - s.start) * UNIT;
        if (s.kind === 'idle') {
          return (
            <g key={i} {...interactiveProps(s, idleLabel)}>
              <rect
                x={x + 1}
                y={TOP + 1}
                width={w - 2}
                height={H - 2}
                rx={3}
                fill="transparent"
                stroke="rgb(var(--border))"
                strokeDasharray="4 3"
              />
              {w >= 40 && (
                <text
                  x={x + w / 2}
                  y={TOP + H / 2 + 4}
                  textAnchor="middle"
                  fontSize={11}
                  fill="rgb(var(--muted))"
                >
                  {idleLabel}
                </text>
              )}
            </g>
          );
        }
        if (s.kind === 'cs') {
          return (
            <g key={i} {...interactiveProps(s, `${csLabel} → ${labelOf(s.proc!)}`)}>
              <rect
                x={x + 1}
                y={TOP + 1}
                width={w - 2}
                height={H - 2}
                rx={3}
                fill={`url(#${patternId})`}
              />
              <title>{`${csLabel} → ${labelOf(s.proc!)}`}</title>
            </g>
          );
        }
        const label = labelOf(s.proc!);
        const fitsLabel = w >= label.length * 7 + 8;
        return (
          <g key={i} {...interactiveProps(s, label)}>
            <rect
              x={x + 1}
              y={TOP + 1}
              width={w - 2}
              height={H - 2}
              rx={3}
              fill={procFill(s.proc!)}
            />
            <title>{`${label} (${s.start}–${s.end})`}</title>
            {fitsLabel && (
              <text
                x={x + w / 2}
                y={TOP + H / 2 + 4}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill={procInk(s.proc!)}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
      {current !== undefined && current < span && (
        <rect
          // the hook useScrollIntoView(box, '[data-current]', …) keeps this cell in view
          data-current=""
          x={8 + current * UNIT}
          y={TOP - 3}
          width={UNIT}
          height={H + 6}
          rx={4}
          fill="none"
          stroke="rgb(var(--text))"
          strokeWidth={2}
          pointerEvents="none"
        />
      )}
      {sortedTicks.map((t) => (
        <g key={t}>
          <line
            x1={8 + t * UNIT}
            x2={8 + t * UNIT}
            y1={TOP + H}
            y2={TOP + H + 4}
            stroke="rgb(var(--muted))"
          />
          {labeledTicks.has(t) && (
            <text
              x={8 + t * UNIT}
              y={TOP + H + 16}
              textAnchor="middle"
              fontSize={11}
              fill="rgb(var(--muted))"
            >
              {t}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
