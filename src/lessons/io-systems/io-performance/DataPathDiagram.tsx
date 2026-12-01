import { useId } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import type { IoPath, IoPerfResult } from './engine';
import { formatPct } from './format';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const VIEW_W = 680;
const VIEW_H = 194;

/** Same format as the metric cards: digit grouping, at most one decimal (12,400%, < 0.1%). */
const pct = (v: number) => formatPct(v, 1, 'en-US');

export function DataPathDiagram({ path, result, t }: { path: IoPath; result: IoPerfResult; t: T }) {
  const uid = useId();
  const { withColon } = useI18n();
  const dmaArrow = `${uid}-dma`;
  const cpuArrow = `${uid}-cpu`;
  const zeroArrow = `${uid}-zero`;

  const usesUser = path === 'read-write';
  const usesMmap = path === 'mmap-write';
  const usesSgDma = path === 'sendfile-sg';
  const hasPageToSockCopy = path === 'mmap-write' || path === 'sendfile';

  const total = result.totalCpuPct;
  const barCap = Math.max(100, total);
  const swW = (result.switchCpuPct / barCap) * 100;
  const copyW = (result.copyCpuPct / barCap) * 100;
  const irqW = (result.irqCpuPct / barCap) * 100;

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea label={t('diagram.label')} minWidth={minWidthFor(VIEW_W, 9.5)}>
        <svg
          role="img"
          aria-label={t('diagram.label')}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <marker
              id={dmaArrow}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--p1))" />
            </marker>
            <marker
              id={cpuArrow}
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
              id={zeroArrow}
              markerUnits="userSpaceOnUse"
              refX="6"
              refY="3.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0.5 L 7 3.5 L 0 6.5 z" fill="rgb(var(--ok))" />
            </marker>
          </defs>

          {/* Background frame */}
          <rect
            x={4}
            y={4}
            width={VIEW_W - 8}
            height={VIEW_H - 8}
            rx={10}
            fill="rgb(var(--surface-2) / 0.4)"
            stroke="rgb(var(--border))"
          />

          {/* Privilege boundary */}
          <line
            x1={12}
            y1={76}
            x2={VIEW_W - 12}
            y2={76}
            stroke="rgb(var(--muted) / 0.45)"
            strokeWidth={1.25}
            strokeDasharray="5 4"
          />
          <rect x={14} y={67} width={128} height={17} rx={4} fill="rgb(var(--surface-2))" />
          <text
            x={78}
            y={79}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('diagram.bound')}
          </text>

          {/* User Buffer (top center) */}
          <g opacity={usesUser || usesMmap ? 1 : 0.45}>
            <rect
              x={264}
              y={14}
              width={152}
              height={44}
              rx={8}
              fill={usesUser ? 'rgb(var(--warn) / 0.12)' : 'rgb(var(--surface))'}
              stroke={
                usesUser
                  ? 'rgb(var(--warn))'
                  : usesMmap
                    ? 'rgb(var(--accent))'
                    : 'rgb(var(--border))'
              }
              strokeWidth={usesUser || usesMmap ? 1.75 : 1.25}
            />
            <text
              x={340}
              y={40}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fill="rgb(var(--text))"
            >
              {t('diagram.user')}
            </text>
          </g>

          {/* Zero-copy status pill */}
          {usesSgDma && (
            <g>
              <rect
                x={516}
                y={24}
                width={136}
                height={24}
                rx={12}
                fill="rgb(var(--ok) / 0.16)"
                stroke="rgb(var(--ok))"
                strokeWidth={1.25}
              />
              <text
                x={584}
                y={40}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="rgb(var(--ok))"
              >
                {t('diagram.zeroCopy')}
              </text>
            </g>
          )}

          {/* Kernel / Hardware nodes */}
          {/* Disk */}
          <rect
            x={16}
            y={104}
            width={90}
            height={48}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--border))"
            strokeWidth={1.25}
          />
          <text
            x={61}
            y={132}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('diagram.disk')}
          </text>

          {/* Page Cache */}
          <rect
            x={158}
            y={104}
            width={132}
            height={48}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--accent))"
            strokeWidth={1.5}
          />
          <text
            x={224}
            y={132}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('diagram.pc')}
          </text>

          {/* Socket Buffer */}
          <g opacity={usesSgDma ? 0.45 : 1}>
            <rect
              x={390}
              y={104}
              width={132}
              height={48}
              rx={8}
              fill="rgb(var(--surface))"
              stroke="rgb(var(--border))"
              strokeWidth={1.25}
            />
            <text
              x={456}
              y={132}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight={700}
              fill="rgb(var(--text))"
            >
              {t('diagram.sock')}
            </text>
          </g>

          {/* NIC */}
          <rect
            x={574}
            y={104}
            width={90}
            height={48}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--border))"
            strokeWidth={1.25}
          />
          <text
            x={619}
            y={132}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('diagram.nic')}
          </text>

          {/* DMA #1: Disk -> Page Cache (always active) */}
          <line
            x1={106}
            y1={128}
            x2={156}
            y2={128}
            stroke="rgb(var(--p1))"
            strokeWidth={2.25}
            markerEnd={`url(#${dmaArrow})`}
          />
          <text
            x={131}
            y={119}
            textAnchor="middle"
            fontSize={10}
            fontWeight={700}
            fill="rgb(var(--p1))"
            className="font-mono"
          >
            {t('diagram.dma')}
          </text>

          {/* read() + write(): Page Cache -> User -> Socket Buf */}
          {usesUser && (
            <g>
              <path
                d="M 224 104 L 224 36 L 262 36"
                fill="none"
                stroke="rgb(var(--warn))"
                strokeWidth={2.25}
                markerEnd={`url(#${cpuArrow})`}
              />
              <rect
                x={185}
                y={67}
                width={78}
                height={18}
                rx={4}
                fill="rgb(var(--surface))"
                stroke="rgb(var(--warn))"
                strokeWidth={1}
              />
              <text
                x={224}
                y={79.5}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill="rgb(var(--warn))"
              >
                {t('diagram.cpuCopy')}
              </text>

              <path
                d="M 416 36 L 456 36 L 456 102"
                fill="none"
                stroke="rgb(var(--warn))"
                strokeWidth={2.25}
                markerEnd={`url(#${cpuArrow})`}
              />
              <rect
                x={417}
                y={67}
                width={78}
                height={18}
                rx={4}
                fill="rgb(var(--surface))"
                stroke="rgb(var(--warn))"
                strokeWidth={1}
              />
              <text
                x={456}
                y={79.5}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill="rgb(var(--warn))"
              >
                {t('diagram.cpuCopy')}
              </text>
            </g>
          )}

          {/* mmap() shared mapping link */}
          {usesMmap && (
            <g>
              <path
                d="M 224 104 L 224 36 L 264 36"
                fill="none"
                stroke="rgb(var(--accent))"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
              <rect
                x={171}
                y={67}
                width={106}
                height={18}
                rx={4}
                fill="rgb(var(--surface))"
                stroke="rgb(var(--accent))"
                strokeWidth={1}
              />
              <text
                x={224}
                y={79.5}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill="rgb(var(--accent))"
              >
                {t('diagram.mmap')}
              </text>
            </g>
          )}

          {/* Page Cache -> Socket Buf CPU copy (mmap-write and sendfile) */}
          {hasPageToSockCopy && (
            <g>
              <line
                x1={290}
                y1={128}
                x2={388}
                y2={128}
                stroke="rgb(var(--warn))"
                strokeWidth={2.25}
                markerEnd={`url(#${cpuArrow})`}
              />
              <text
                x={340}
                y={119}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="rgb(var(--warn))"
              >
                {t('diagram.cpuCopy')}
              </text>
            </g>
          )}

          {/* DMA #2: Socket Buf -> NIC (all except sendfile-sg) or SG-DMA bypass */}
          {!usesSgDma ? (
            <g>
              <line
                x1={522}
                y1={128}
                x2={572}
                y2={128}
                stroke="rgb(var(--p1))"
                strokeWidth={2.25}
                markerEnd={`url(#${dmaArrow})`}
              />
              <text
                x={547}
                y={119}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="rgb(var(--p1))"
                className="font-mono"
              >
                {t('diagram.dma')}
              </text>
            </g>
          ) : (
            <g>
              <path
                d="M 224 152 L 224 172 L 619 172 L 619 154"
                fill="none"
                stroke="rgb(var(--ok))"
                strokeWidth={2.5}
                markerEnd={`url(#${zeroArrow})`}
              />
              <rect
                x={348}
                y={162}
                width={148}
                height={18}
                rx={4}
                fill="rgb(var(--surface))"
                stroke="rgb(var(--ok))"
                strokeWidth={1}
              />
              <text
                x={422}
                y={174.5}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill="rgb(var(--ok))"
              >
                {t('diagram.sgDma')}
              </text>
            </g>
          )}
        </svg>
      </ScrollArea>

      {/* Stacked 1-core CPU budget bar */}
      <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-muted">{t('bar.title')}</span>
          <span
            className={`font-semibold ${
              result.saturated ? 'text-err' : total > 75 ? 'text-warn' : 'text-ok'
            }`}
          >
            <span className="font-mono tabular-nums">{`${pct(total)}`}</span>
            {result.saturated && ` · ${t('bar.saturated')}`}
          </span>
        </div>
        <div className="relative flex h-3.5 w-full overflow-hidden rounded-full bg-surface">
          {swW > 0 && (
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${swW}%` }}
              title={withColon(t('bar.sw')) + pct(result.switchCpuPct)}
            />
          )}
          {copyW > 0 && (
            <div
              className="h-full bg-[rgb(var(--p2))] transition-all"
              style={{ width: `${copyW}%` }}
              title={withColon(t('bar.copy')) + pct(result.copyCpuPct)}
            />
          )}
          {irqW > 0 && (
            <div
              className="h-full bg-[rgb(var(--p6))] transition-all"
              style={{ width: `${irqW}%` }}
              title={withColon(t('bar.irq')) + pct(result.irqCpuPct)}
            />
          )}
          {result.saturated && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-text"
              style={{ left: `${(100 / barCap) * 100}%` }}
              aria-hidden="true"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3 rounded-sm bg-accent" aria-hidden="true" />
            {withColon(t('bar.sw'))}
            <strong className="font-mono text-text tabular-nums">{pct(result.switchCpuPct)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-3 rounded-sm bg-[rgb(var(--p2))]"
              aria-hidden="true"
            />
            {withColon(t('bar.copy'))}
            <strong className="font-mono text-text tabular-nums">{pct(result.copyCpuPct)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-3 rounded-sm bg-[rgb(var(--p6))]"
              aria-hidden="true"
            />
            {withColon(t('bar.irq'))}
            <strong className="font-mono text-text tabular-nums">{pct(result.irqCpuPct)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
