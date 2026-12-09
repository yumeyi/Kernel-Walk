import { useId, useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { procFill } from '@/components/procColor';
import type { ArrowId, LayerId, LifecycleState, ProcState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const VIEW_W = 680;
const VIEW_H = 364;

const BOX_X = 112;
const BOX_W = 224;
const BOUND_X1 = 8;
const BOUND_X2 = 444;

const LAYERS: {
  id: LayerId;
  y: number;
  h: number;
  titleKey: StringKey;
  subKey: StringKey;
}[] = [
  { id: 'user', y: 14, h: 64, titleKey: 'layer.user', subKey: 'layer.userSub' },
  { id: 'kernel', y: 102, h: 66, titleKey: 'layer.kernel', subKey: 'layer.kernelSub' },
  { id: 'driver', y: 186, h: 66, titleKey: 'layer.driver', subKey: 'layer.driverSub' },
  { id: 'hardware', y: 278, h: 68, titleKey: 'layer.hardware', subKey: 'layer.hardwareSub' },
];

interface ArrowSpec {
  id: ArrowId;
  side: 'left' | 'right' | 'dma';
  y1: number;
  y2: number;
  labelKey: StringKey;
  errLabelKey?: StringKey;
}

const ARROWS: ArrowSpec[] = [
  { id: 'down-syscall', side: 'left', y1: 56, y2: 122, labelKey: 'arrow.syscall' },
  { id: 'down-driver', side: 'left', y1: 148, y2: 208, labelKey: 'arrow.driver' },
  { id: 'down-mmio', side: 'left', y1: 230, y2: 304, labelKey: 'arrow.mmio' },
  {
    id: 'dma-ram',
    side: 'dma',
    y1: 294,
    y2: 144,
    labelKey: 'arrow.dma',
    errLabelKey: 'arrow.dmaAbort',
  },
  { id: 'up-irq', side: 'right', y1: 320, y2: 224, labelKey: 'arrow.irq' },
  { id: 'up-wake', side: 'right', y1: 204, y2: 144, labelKey: 'arrow.wake' },
  { id: 'up-sysret', side: 'right', y1: 120, y2: 52, labelKey: 'arrow.sysret' },
  { id: 'up-hit', side: 'right', y1: 124, y2: 56, labelKey: 'arrow.hit' },
];

const PROC_TONE: Record<ProcState, string> = {
  running: 'rgb(var(--ok))',
  ready: 'rgb(var(--accent))',
  blocked: 'rgb(var(--warn))',
  interrupted: 'rgb(var(--ok))',
};

export function Stage({ state, t }: { state: LifecycleState; t: T }) {
  const uid = useId();
  const { withColon, locale } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  // Arrow labels sit at both edges; on a phone keep the active one in view.
  useScrollIntoView(box, '[data-current]', [state.activeArrow, state.phase]);
  const markerDown = `${uid}-down`;
  const markerUp = `${uid}-up`;
  const markerDma = `${uid}-dma`;
  const markerErr = `${uid}-err`;

  const layerErr = (id: LayerId): boolean => {
    if (!state.isError) return false;
    if (id === 'hardware' && state.activeLayer === 'hardware') return true;
    if (id === 'driver' && state.phase === 'irq') return true;
    if (id === 'kernel' && (state.phase === 'wakeup' || state.phase === 'finish')) return true;
    if (id === 'user' && state.phase === 'return') return true;
    return false;
  };

  const renderArrow = (spec: ArrowSpec) => {
    const active = state.activeArrow === spec.id;
    if (!active && spec.id === 'up-hit') return null;

    const isErrArrow = state.isError && active;

    const stroke = !active
      ? 'rgb(var(--border))'
      : isErrArrow
        ? 'rgb(var(--err))'
        : spec.side === 'left'
          ? 'rgb(var(--accent))'
          : spec.side === 'dma'
            ? 'rgb(var(--warn))'
            : 'rgb(var(--ok))';

    const marker = !active
      ? undefined
      : isErrArrow
        ? `url(#${markerErr})`
        : spec.side === 'left'
          ? `url(#${markerDown})`
          : spec.side === 'dma'
            ? `url(#${markerDma})`
            : `url(#${markerUp})`;

    const boxLeft = BOX_X;
    const boxRight = BOX_X + BOX_W;
    const labelText = t(isErrArrow && spec.errLabelKey ? spec.errLabelKey : spec.labelKey);

    if (spec.side === 'left') {
      const lx = 96;
      const midY = (spec.y1 + spec.y2) / 2;
      return (
        <g key={spec.id} opacity={active ? 1 : 0.35}>
          <path
            d={`M ${boxLeft} ${spec.y1} L ${lx} ${spec.y1} L ${lx} ${spec.y2} L ${boxLeft - 1} ${spec.y2}`}
            fill="none"
            stroke={stroke}
            strokeWidth={active ? 2 : 1.25}
            markerEnd={marker}
          />
          {active && (
            <g data-current="">
              <rect
                x={8}
                y={midY - 9}
                width={82}
                height={18}
                rx={4}
                fill="rgb(var(--surface))"
                stroke={stroke}
                strokeWidth={1}
              />
              <text
                x={49}
                y={midY + 3.5}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill={stroke}
              >
                {labelText}
              </text>
            </g>
          )}
        </g>
      );
    }

    const stemX = spec.side === 'dma' ? 360 : 352;
    const midY = spec.side === 'dma' ? 219 : (spec.y1 + spec.y2) / 2;
    return (
      <g key={spec.id} opacity={active ? 1 : 0.35}>
        <path
          d={`M ${boxRight} ${spec.y1} L ${stemX} ${spec.y1} L ${stemX} ${spec.y2} L ${boxRight + 1} ${spec.y2}`}
          fill="none"
          stroke={stroke}
          strokeWidth={active ? 2.25 : 1.25}
          strokeDasharray={spec.side === 'dma' ? '5 3' : undefined}
          markerEnd={marker}
        />
        {active && (
          <g data-current="">
            <rect
              x={366}
              y={midY - 9}
              width={76}
              height={18}
              rx={4}
              fill="rgb(var(--surface))"
              stroke={stroke}
              strokeWidth={1}
            />
            <text
              x={404}
              y={midY + 3.5}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              fill={stroke}
            >
              {labelText}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea ref={box} label={t('diagram.label')} minWidth={minWidthFor(VIEW_W, 9.5)}>
        <svg
          role="img"
          aria-label={t('diagram.label')}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <marker
              id={markerDown}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--accent))" />
            </marker>
            <marker
              id={markerUp}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--ok))" />
            </marker>
            <marker
              id={markerDma}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--warn))" />
            </marker>
            <marker
              id={markerErr}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--err))" />
            </marker>
          </defs>

          {/* Left column background */}
          <rect
            x={4}
            y={4}
            width={444}
            height={VIEW_H - 8}
            rx={10}
            fill="rgb(var(--surface-2) / 0.4)"
            stroke="rgb(var(--border))"
          />

          {/* Privilege & hardware boundaries */}
          <g>
            <line
              x1={BOUND_X1}
              y1={90}
              x2={BOUND_X2}
              y2={90}
              stroke="rgb(var(--muted) / 0.45)"
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            <rect
              x={BOX_X + 12}
              y={81}
              width={BOX_W - 24}
              height={17}
              rx={4}
              fill="rgb(var(--surface-2))"
            />
            <text
              x={BOX_X + BOX_W / 2}
              y={93}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={600}
              fill="rgb(var(--muted))"
            >
              {t('bound.priv')}
            </text>

            <line
              x1={BOUND_X1}
              y1={265}
              x2={BOUND_X2}
              y2={265}
              stroke="rgb(var(--muted) / 0.45)"
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            <rect
              x={BOX_X + 12}
              y={256}
              width={BOX_W - 24}
              height={17}
              rx={4}
              fill="rgb(var(--surface-2))"
            />
            <text
              x={BOX_X + BOX_W / 2}
              y={268}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={600}
              fill="rgb(var(--muted))"
            >
              {t('bound.hw')}
            </text>
          </g>

          {/* Arrows (inactive first so active draws cleanly on top) */}
          {ARROWS.filter((a) => state.activeArrow !== a.id).map(renderArrow)}
          {ARROWS.filter((a) => state.activeArrow === a.id).map(renderArrow)}

          {/* 4 architectural layer cards */}
          {LAYERS.map((layer) => {
            const active = state.activeLayer === layer.id;
            const err = layerErr(layer.id);
            const stroke = err
              ? 'rgb(var(--err))'
              : active
                ? 'rgb(var(--accent))'
                : 'rgb(var(--border))';
            const fill = err
              ? 'rgb(var(--err) / 0.12)'
              : active
                ? 'rgb(var(--accent) / 0.1)'
                : 'rgb(var(--surface))';
            return (
              <g key={layer.id}>
                <rect
                  x={BOX_X}
                  y={layer.y}
                  width={BOX_W}
                  height={layer.h}
                  rx={8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={active || err ? 2 : 1.25}
                />
                <text
                  x={BOX_X + BOX_W / 2}
                  y={layer.y + 26}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  fill={
                    err ? 'rgb(var(--err))' : active ? 'rgb(var(--accent))' : 'rgb(var(--text))'
                  }
                >
                  {t(layer.titleKey)}
                </text>
                <text
                  x={BOX_X + BOX_W / 2}
                  y={layer.y + 46}
                  textAnchor="middle"
                  fontSize={10}
                  fill="rgb(var(--muted))"
                >
                  {t(layer.subKey, { blk: state.blockNum })}
                </text>
              </g>
            );
          })}

          {/* Right column Card 1: CPU & Privilege */}
          <rect
            x={456}
            y={14}
            width={212}
            height={96}
            rx={8}
            fill="rgb(var(--surface))"
            stroke={state.cpuMode === 'kernel' ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={1.5}
          />
          <text x={468} y={33} fontSize={11} fontWeight={700} fill="rgb(var(--muted))">
            {t('card.cpu')}
          </text>
          <text x={468} y={56} fontSize={11} fill="rgb(var(--muted))">
            {t('cpu.mode')}
          </text>
          <rect
            x={574}
            y={42}
            width={82}
            height={19}
            rx={4}
            fill={
              state.cpuMode === 'kernel' ? 'rgb(var(--accent) / 0.16)' : 'rgb(var(--ok) / 0.16)'
            }
          />
          <text
            x={615}
            y={55}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill={state.cpuMode === 'kernel' ? 'rgb(var(--accent))' : 'rgb(var(--ok))'}
          >
            {t(state.cpuMode === 'kernel' ? 'cpu.kernel' : 'cpu.user')}
          </text>
          <text x={468} y={78} fontSize={11} fill="rgb(var(--muted))">
            {t('cpu.ctx')}
          </text>
          <text
            x={656}
            y={78}
            textAnchor="end"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--text))"
            className="font-mono"
          >
            {t(`ctx.${state.cpuContext}` as StringKey)}
          </text>
          <text x={468} y={99} fontSize={11} fill="rgb(var(--muted))">
            {t('strip.buf')}
          </text>
          <text
            x={656}
            y={99}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={600}
            fill={
              state.userBufState === 'filled'
                ? 'rgb(var(--ok))'
                : state.userBufState === 'unchanged'
                  ? 'rgb(var(--err))'
                  : 'rgb(var(--muted))'
            }
          >
            {t(`buf.${state.userBufState}` as StringKey)}
          </text>

          {/* Right column Card 2: Scheduler & Processes */}
          <rect
            x={456}
            y={120}
            width={212}
            height={84}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--border))"
            strokeWidth={1.25}
          />
          <text x={468} y={139} fontSize={11} fontWeight={700} fill="rgb(var(--muted))">
            {t('card.procs')}
          </text>
          {(
            [
              { idx: 0, label: t('proc.p1'), st: state.p1State, y: 163 },
              { idx: 1, label: t('proc.p2'), st: state.p2State, y: 190 },
            ] as const
          ).map((p) => (
            <g key={p.idx}>
              <circle cx={474} cy={p.y - 3.5} r={5} fill={procFill(p.idx)} />
              <text
                x={485}
                y={p.y}
                fontSize={11.5}
                fontWeight={700}
                fill="rgb(var(--text))"
                className="font-mono"
              >
                {p.label}
              </text>
              <text
                x={656}
                y={p.y}
                textAnchor="end"
                fontSize={10.5}
                fontWeight={700}
                fill={PROC_TONE[p.st]}
                // zh names the states in Chinese (Fix16 L-U19-05): no CJK inside font-mono
                className={locale === 'en' ? 'font-mono' : undefined}
              >
                {t(`pstate.${p.st}` as StringKey)}
              </text>
            </g>
          ))}

          {/* Right column Card 3: Hardware & Return */}
          <rect
            x={456}
            y={214}
            width={212}
            height={136}
            rx={8}
            fill="rgb(var(--surface))"
            stroke={state.isError ? 'rgb(var(--err))' : 'rgb(var(--border))'}
            strokeWidth={state.isError ? 1.5 : 1.25}
          />
          <text x={468} y={233} fontSize={11} fontWeight={700} fill="rgb(var(--muted))">
            {t('card.io')}
          </text>

          <text x={468} y={255} fontSize={11} fill="rgb(var(--muted))">
            {t('io.cache')}
          </text>
          <text
            x={656}
            y={255}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={700}
            fill={
              state.cacheState === 'hit' || state.cacheState === 'cached'
                ? 'rgb(var(--ok))'
                : state.cacheState === 'miss'
                  ? 'rgb(var(--warn))'
                  : 'rgb(var(--muted))'
            }
          >
            {t(`cache.${state.cacheState}` as StringKey)}
          </text>

          <text x={468} y={277} fontSize={11} fill="rgb(var(--muted))">
            {t('io.ctrl')}
          </text>
          <text
            x={656}
            y={277}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={700}
            fill={
              state.ctrlStatus === 'ERR'
                ? 'rgb(var(--err))'
                : state.ctrlStatus === 'BUSY'
                  ? 'rgb(var(--warn))'
                  : state.ctrlStatus === 'OK'
                    ? 'rgb(var(--ok))'
                    : 'rgb(var(--muted))'
            }
            className="font-mono"
          >
            {state.ctrlStatus}
          </text>

          <text x={468} y={299} fontSize={11} fill="rgb(var(--muted))">
            {t('io.dma')}
          </text>
          <text
            x={656}
            y={299}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={700}
            fill={
              state.dmaState === 'abort'
                ? 'rgb(var(--err))'
                : state.dmaState === 'active'
                  ? 'rgb(var(--warn))'
                  : state.dmaState === 'done'
                    ? 'rgb(var(--ok))'
                    : 'rgb(var(--muted))'
            }
            className="font-mono"
          >
            {t(`dma.${state.dmaState}` as StringKey)}
          </text>

          <text x={468} y={321} fontSize={11} fill="rgb(var(--muted))">
            {t('io.irq')}
          </text>
          <text
            x={656}
            y={321}
            textAnchor="end"
            fontSize={10.5}
            fontWeight={700}
            fill={state.irqState === 'in-service' ? 'rgb(var(--accent))' : 'rgb(var(--muted))'}
          >
            {t(`irq.${state.irqState}` as StringKey)}
          </text>

          <text x={468} y={342} fontSize={11} fill="rgb(var(--muted))">
            {t('io.ret')}
          </text>
          <text
            x={656}
            y={342}
            textAnchor="end"
            fontSize={11}
            fontWeight={700}
            fill={
              state.isError && state.returnVal !== '—'
                ? 'rgb(var(--err))'
                : state.returnVal === '4096'
                  ? 'rgb(var(--ok))'
                  : 'rgb(var(--muted))'
            }
            className="font-mono"
          >
            {state.returnVal}
          </text>
        </svg>
      </ScrollArea>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded-sm bg-accent" aria-hidden="true" />
          {t('legend.down')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-4 rounded-sm border border-dashed border-warn bg-warn/40"
            aria-hidden="true"
          />
          {t('legend.dma')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded-sm bg-ok" aria-hidden="true" />
          {t('legend.up')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 rounded-sm bg-err" aria-hidden="true" />
          {t('legend.err')}
        </span>
      </div>

      {/* Live counter strip */}
      <div
        role="group"
        aria-label={t('strip.title')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('strip.title'))}</span>
        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('strip.modeSw')}</span>
          <span className="font-mono font-semibold tabular-nums">{state.modeSwitches}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('strip.ctxSw')}</span>
          <span className="font-mono font-semibold tabular-nums">{state.contextSwitches}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('strip.dma')}</span>
          <span className="font-mono font-semibold tabular-nums">{state.dmaTransfers}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('strip.copy')}</span>
          <span className="font-mono font-semibold tabular-nums">{state.cpuCopies}</span>
        </span>
      </div>
    </div>
  );
}
