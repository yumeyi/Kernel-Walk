import { useId } from 'react';
import { changed } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { PARTS, type Part, type State } from './engine';
import type { StringKey } from './strings';

/** Node names and the bus label; notes under them (CPU state, block counters, IRQ). */
const NODE_FONT = 13;
const SUB_FONT = 12;

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  state,
  prev,
  blocks,
  t,
}: {
  state: State;
  prev?: State;
  /** Only the disk-read scenarios move 4 blocks; a plain load shows no block counters. */
  blocks: boolean;
  t: T;
}) {
  const { joinList } = useI18n();
  const arrowId = useId();
  const mutedArrowId = useId();
  const is = (p: Part) => state.active.includes(p);

  const cpuNote = state.irq
    ? t('irq.on')
    : state.cpuFree
      ? t('cpu.free')
      : is('cpu')
        ? t('cpu.busy')
        : undefined;

  const cpuBus = is('cpu') && is('bus');
  const cpuCache = is('cpu') && is('cache');
  // a link lights only when both of its ends take part in the step
  const cacheBus = is('cache') && is('bus');
  const memBus = is('mem') && is('bus');
  const ctrlBus = is('ctrl') && is('bus');
  const devCtrl = is('dev') && is('ctrl');
  const cpuChanged = changed(prev, state, (s) => `${s.cpuFree}-${s.irq}`);
  const busChanged = changed(prev, state, (s) => s.moving);
  const memChanged = changed(prev, state, (s) => s.memory);
  const ctrlChanged = changed(prev, state, (s) => s.buffer);

  const halo = (x: number, y: number, w: number, h: number, rx: number, on: boolean) =>
    on ? (
      <rect
        x={x - 3}
        y={y - 3}
        width={w + 6}
        height={h + 6}
        rx={rx + 2}
        fill="none"
        stroke="rgb(var(--accent) / 0.8)"
        strokeWidth={2}
        className="delta"
      />
    ) : null;

  return (
    <div
      className="flex flex-col gap-2"
      role="group"
      aria-label={joinList(PARTS.map((p) => t(`part.${p}` as StringKey)))}
    >
      <ScrollArea
        label={t('diagram.label')}
        minWidth={minWidthFor(600, SUB_FONT)}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox="0 0 600 185"
          className="block h-auto w-full"
          role="img"
          aria-label={t('diagram.label')}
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
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--accent))" />
            </marker>
            <marker
              id={mutedArrowId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--border))" />
            </marker>
          </defs>
          {/* Bus */}
          <rect
            x={20}
            y={76}
            width={560}
            height={28}
            rx={6}
            fill={is('bus') ? 'rgb(var(--accent) / 0.18)' : 'rgb(var(--surface-2))'}
            stroke={is('bus') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('bus') ? 2.2 : 1.5}
          />
          {halo(20, 76, 560, 28, 6, busChanged)}
          <text
            x={300}
            y={94}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.bus')}
            {state.moving ? ` · ${t(`moving.${state.moving}` as StringKey)}` : ''}
          </text>
          {/* CPU ↔ Cache link */}
          <line
            x1={240}
            y1={33}
            x2={350}
            y2={33}
            stroke={cpuCache ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={cpuCache ? 2.5 : 1.5}
            markerEnd={`url(#${cpuCache ? arrowId : mutedArrowId})`}
            markerStart={`url(#${cpuCache ? arrowId : mutedArrowId})`}
          />
          {/* Vertical links to Bus */}
          <line
            x1={140}
            y1={56}
            x2={140}
            y2={76}
            stroke={cpuBus ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={cpuBus ? 2.5 : 1.5}
            markerEnd={`url(#${cpuBus ? arrowId : mutedArrowId})`}
            markerStart={`url(#${cpuBus ? arrowId : mutedArrowId})`}
          />
          <line
            x1={450}
            y1={56}
            x2={450}
            y2={76}
            stroke={cacheBus ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={cacheBus ? 2.5 : 1.5}
          />
          <line
            x1={105}
            y1={104}
            x2={105}
            y2={126}
            stroke={memBus ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={memBus ? 2.5 : 1.5}
          />
          <line
            x1={300}
            y1={104}
            x2={300}
            y2={126}
            stroke={ctrlBus ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={ctrlBus ? 2.5 : 1.5}
          />
          <line
            x1={390}
            y1={150}
            x2={420}
            y2={150}
            stroke={devCtrl ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={devCtrl ? 2.5 : 1.5}
          />
          {/* IRQ line: routed below the Cache box so it never passes behind nodes */}
          <path
            d="M 328 126 L 328 114 L 568 114 L 568 68 L 220 68 L 220 56"
            fill="none"
            stroke={state.irq ? 'rgb(var(--warn))' : 'rgb(var(--border))'}
            strokeWidth={state.irq ? 2.2 : 1}
            strokeDasharray="4 3"
          />
          {state.irq && (
            <text
              x={295}
              y={64}
              textAnchor="middle"
              fontSize={SUB_FONT}
              fontWeight={700}
              fill="rgb(var(--warn))"
            >
              IRQ!
            </text>
          )}
          {/* Top nodes */}
          <rect
            x={40}
            y={10}
            width={200}
            height={46}
            rx={8}
            fill="rgb(var(--surface-2))"
            stroke={is('cpu') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('cpu') ? 2.2 : 1.5}
          />
          {halo(40, 10, 200, 46, 8, cpuChanged)}
          <text
            x={140}
            y={30}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.cpu')}
          </text>
          <text x={140} y={46} textAnchor="middle" fontSize={SUB_FONT} fill="rgb(var(--muted))">
            {cpuNote ?? ''}
          </text>

          <rect
            x={350}
            y={10}
            width={200}
            height={46}
            rx={8}
            fill="rgb(var(--surface-2))"
            stroke={is('cache') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('cache') ? 2.2 : 1.5}
          />
          <text
            x={450}
            y={36}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.cache')}
          </text>

          {/* Bottom nodes */}
          <rect
            x={20}
            y={126}
            width={170}
            height={48}
            rx={8}
            fill="rgb(var(--surface-2))"
            stroke={is('mem') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('mem') ? 2.2 : 1.5}
          />
          {halo(20, 126, 170, 48, 8, memChanged)}
          <text
            x={105}
            y={blocks ? 146 : 154}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.mem')}
          </text>
          {blocks && (
            <text x={105} y={163} textAnchor="middle" fontSize={SUB_FONT} fill="rgb(var(--muted))">
              {t('mem.filled', { n: state.memory })}
            </text>
          )}

          <rect
            x={210}
            y={126}
            width={180}
            height={48}
            rx={8}
            fill="rgb(var(--surface-2))"
            stroke={is('ctrl') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('ctrl') ? 2.2 : 1.5}
          />
          {halo(210, 126, 180, 48, 8, ctrlChanged)}
          <text
            x={300}
            y={blocks ? 146 : 154}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.ctrl')}
          </text>
          {blocks && (
            <text x={300} y={163} textAnchor="middle" fontSize={SUB_FONT} fill="rgb(var(--muted))">
              {t('ctrl.buffer', { n: state.buffer })}
            </text>
          )}

          <rect
            x={420}
            y={126}
            width={160}
            height={48}
            rx={8}
            fill="rgb(var(--surface-2))"
            stroke={is('dev') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={is('dev') ? 2.2 : 1.5}
          />
          <text
            x={500}
            y={154}
            textAnchor="middle"
            fontSize={NODE_FONT}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('part.dev')}
          </text>
        </svg>
      </ScrollArea>
      <DeltaLegend />
    </div>
  );
}
