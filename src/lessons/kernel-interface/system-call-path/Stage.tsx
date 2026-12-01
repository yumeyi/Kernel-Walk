import { useId } from 'react';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useMediaQuery } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { LAYERS, REGS, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const USER_LAYERS = ['app', 'libc', 'wrapper'] as const;

/**
 * Two layouts of the same diagram: user and kernel side by side (≥ sm), or stacked with the CPU
 * gate between them on narrow screens, where a 600-wide drawing would shrink its text below 10 px
 * (ARCHITECTURE §8).
 */
const NARROW = '(max-width: 639.98px)';
const SIDE_BY_SIDE = {
  w: 600,
  h: 165,
  pitch: 38,
  zone: { user: { x: 8, y: 8, w: 250, h: 148 }, kernel: { x: 342, y: 8, w: 250, h: 148 } },
  cpu: { x: 268, y: 64 },
  trap: { x1: 262, y1: 58, x2: 338, y2: 58 },
  back: { x1: 338, y1: 108, x2: 262, y2: 108 },
  font: { mode: 10, cpu: 10, instr: 9, layer: 10.5 },
};
const STACKED = {
  w: 320,
  h: 336,
  pitch: 34,
  zone: { user: { x: 8, y: 8, w: 304, h: 126 }, kernel: { x: 8, y: 202, w: 304, h: 126 } },
  cpu: { x: 128, y: 149 },
  trap: { x1: 108, y1: 138, x2: 108, y2: 198 },
  back: { x1: 212, y1: 198, x2: 212, y2: 138 },
  font: { mode: 11, cpu: 11, instr: 10, layer: 12 },
};
const KERNEL_LAYERS = ['entry', 'table', 'handler'] as const;

export function Stage({
  state,
  prev,
  direct,
  t,
}: {
  state: State;
  prev?: State;
  /** The failing call skips printf() and calls write() itself. */
  direct: boolean;
  t: T;
}) {
  const { withColon } = useI18n();
  const g = useMediaQuery(NARROW) ? STACKED : SIDE_BY_SIDE;
  const arrowId = useId();
  const layerLabel = (l: string) =>
    t((l === 'app' && direct ? 'layer.appWrite' : `layer.${l}`) as StringKey);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg border border-border bg-surface p-2">
        <svg
          viewBox={`0 0 ${g.w} ${g.h}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t(state.kernel ? 'mode.kernel' : 'mode.user')}
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--accent))" />
            </marker>
          </defs>
          {/* User / Kernel boundary zones */}
          {(['user', 'kernel'] as const).map((m) => {
            const z = g.zone[m];
            const tone = m === 'user' ? 'ok' : 'err';
            return (
              <g key={m}>
                <rect
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h}
                  rx={8}
                  fill={`rgb(var(--${tone}) / 0.05)`}
                  stroke={`rgb(var(--${tone}) / 0.5)`}
                />
                <text
                  x={z.x + 10}
                  y={z.y + 16}
                  fontSize={g.font.mode}
                  fontWeight={700}
                  fill={`rgb(var(--${tone}))`}
                >
                  {t(`mode.${m}`)}
                </text>
              </g>
            );
          })}

          {/* CPU Trap Gate */}
          <line
            {...g.trap}
            stroke={
              state.phase === 'trap' && !state.kernel ? 'rgb(var(--accent))' : 'rgb(var(--border))'
            }
            strokeWidth={2}
            markerEnd={`url(#${arrowId})`}
          />
          <line
            {...g.back}
            stroke={
              state.phase === 'return' && state.layer === 'cpu'
                ? 'rgb(var(--accent))'
                : 'rgb(var(--border))'
            }
            strokeWidth={2}
            markerEnd={`url(#${arrowId})`}
          />
          <rect
            x={g.cpu.x}
            y={g.cpu.y}
            width={64}
            height={38}
            rx={6}
            fill="rgb(var(--surface-2))"
            stroke={state.layer === 'cpu' ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={state.layer === 'cpu' ? 2.5 : 1.5}
          />
          <text
            x={g.cpu.x + 32}
            y={g.cpu.y + 17}
            textAnchor="middle"
            fontSize={g.font.cpu}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            CPU
          </text>
          <text
            x={g.cpu.x + 32}
            y={g.cpu.y + 31}
            textAnchor="middle"
            fontSize={g.font.instr}
            fill="rgb(var(--muted))"
          >
            {state.phase === 'return' ? 'sysret' : 'syscall'}
          </text>

          {(['user', 'kernel'] as const).flatMap((m) =>
            (m === 'user' ? USER_LAYERS : KERNEL_LAYERS).map((l, i) => {
              const z = g.zone[m];
              const on = state.layer === l;
              const y = z.y + 28 + i * g.pitch;
              return (
                <g key={l}>
                  <rect
                    x={z.x + 14}
                    y={y}
                    width={z.w - 28}
                    height={g.pitch - 8}
                    rx={6}
                    fill="rgb(var(--surface-2))"
                    stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
                    strokeWidth={on ? 2.2 : 1.2}
                  />
                  <text
                    x={z.x + z.w / 2}
                    y={y + (g.pitch - 8) / 2 + g.font.layer * 0.36}
                    textAnchor="middle"
                    fontSize={g.font.layer}
                    fontWeight={on ? 700 : 500}
                    fill={on ? 'rgb(var(--text))' : 'rgb(var(--muted))'}
                  >
                    {layerLabel(l)}
                  </text>
                </g>
              );
            }),
          )}
        </svg>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <ol className="m-0 flex list-none flex-col gap-1 p-0">
          {LAYERS.map((l) => (
            <li
              key={l}
              className={`rounded-lg border-2 px-3 py-1.5 ${state.layer === l ? 'border-accent bg-accent/10 font-semibold' : 'border-border bg-surface text-muted'}`}
            >
              {layerLabel(l)}
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-2">
          <p
            className={`m-0 rounded-lg border-2 px-3 py-1.5 font-semibold ${state.kernel ? 'border-err bg-err/5' : 'border-ok bg-ok/5'} ${delta(changed(prev, state, (s) => s.kernel))}`}
          >
            {t(state.kernel ? 'mode.kernel' : 'mode.user')}
          </p>
          <section aria-label={t('regs.title')} className="rounded-lg bg-surface px-3 py-2">
            <h3 className="label m-0 mb-1">{t('regs.title')}</h3>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-xs">
              {REGS.map((r) => (
                <div key={r} className="contents">
                  <dt className="text-muted">{r}</dt>
                  <dd className={`m-0 ${delta(changed(prev, state, (s) => s.regs[r]))}`}>
                    {state.regs[r] ?? t('regs.empty')}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="m-0 text-xs">
            {withColon(t('result.title'))}
            <span
              className={`font-mono font-semibold ${delta(changed(prev, state, (s) => s.result))}`}
            >
              {state.result ?? '—'}
            </span>{' '}
            · {withColon(t('errno.title'))}
            <span
              className={`font-mono font-semibold ${delta(changed(prev, state, (s) => s.errno))}`}
            >
              {state.errno ?? '—'}
            </span>
          </p>
          <DeltaLegend />
        </div>
      </div>
    </div>
  );
}
