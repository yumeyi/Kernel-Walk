import { Hotspot } from '@/components/Hotspot';
import { procFill } from '@/components/procColor';
import { PRIVATE, processCount, SHARED, threadCount, type RegionId, type ViewMode } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const W = 640;
const GAP = 10;

interface Props {
  mode: ViewMode;
  selected: RegionId | null;
  onSelect: (id: RegionId) => void;
  t: T;
}

/** Address-space diagram: shared regions on top, one column per thread below. */
export function Diagram({ mode, selected, onSelect, t }: Props) {
  const procs = processCount(mode);
  const threads = threadCount(mode);
  const procW = (W - GAP * (procs + 1)) / procs;
  const sharedCols = procs === 1 ? 4 : 2;
  const sharedRows = 4 / sharedCols;
  const sharedH = 54;
  const top = 34;
  const threadsTop = top + sharedRows * (sharedH + GAP) + 22;
  const colH = { regs: 46, stack: 78, tls: 40 };
  const threadH = 22 + colH.regs + colH.stack + colH.tls + GAP * 2;
  const H = threadsTop + threadH + GAP * 2;

  const box = (
    key: string,
    id: RegionId,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    sub: string,
  ) => {
    const on = selected === id;
    return (
      <Hotspot
        key={key}
        id={id}
        label={`${t(`short.${id}`)} — ${sub}`}
        selected={on}
        dimmed={selected !== null && !on}
        onSelect={(x) => onSelect(x as RegionId)}
      >
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={6}
          fill={fill}
          fillOpacity={on ? 0.35 : 0.14}
          stroke={fill}
          strokeWidth={on ? 3 : 1.5}
        />
        <text
          x={x + w / 2}
          y={y + h / 2 - 2}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t(`short.${id}`)}
        </text>
        <text
          x={x + w / 2}
          y={y + h / 2 + 14}
          textAnchor="middle"
          fontSize={10.5}
          fill="rgb(var(--muted))"
        >
          {sub}
        </text>
      </Hotspot>
    );
  };

  return (
    <svg
      role="group"
      aria-label={t('diagram.label')}
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full font-sans"
    >
      {Array.from({ length: procs }, (_, pi) => {
        const px = GAP + pi * (procW + GAP);
        const innerW = procW - GAP * 2;
        const cellW = (innerW - GAP * (sharedCols - 1)) / sharedCols;
        const colW = (innerW - GAP * (threads - 1)) / threads;
        return (
          <g key={pi}>
            <rect
              x={px}
              y={GAP}
              width={procW}
              height={H - GAP * 2}
              rx={10}
              fill="none"
              stroke="rgb(var(--border))"
              strokeWidth={2}
            />
            <text x={px + 12} y={GAP + 18} fontSize={12} fontWeight={600} fill="rgb(var(--muted))">
              {t('diagram.process', { pid: 1200 + pi * 7 })}
            </text>
            {SHARED.map((id, i) => {
              const cx = px + GAP + (i % sharedCols) * (cellW + GAP);
              const cy = top + Math.floor(i / sharedCols) * (sharedH + GAP);
              return box(
                `${pi}-${id}`,
                id,
                cx,
                cy,
                cellW,
                sharedH,
                'rgb(var(--accent))',
                procs === 1 && threads > 1 ? t('diagram.shared') : t('diagram.perProcess'),
              );
            })}
            <text x={px + 12} y={threadsTop - 6} fontSize={11} fill="rgb(var(--muted))">
              {t('diagram.threads', { n: threads })}
            </text>
            {Array.from({ length: threads }, (_, ti) => {
              const tx = px + GAP + ti * (colW + GAP);
              const color = procFill(ti + pi * 3);
              let y = threadsTop + 20;
              return (
                <g key={ti}>
                  <rect
                    x={tx}
                    y={threadsTop}
                    width={colW}
                    height={threadH}
                    rx={8}
                    fill="none"
                    stroke={color}
                    strokeDasharray="4 3"
                  />
                  <text
                    x={tx + colW / 2}
                    y={threadsTop + 14}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="rgb(var(--muted))"
                  >
                    {t('diagram.thread', { n: ti + 1 })}
                  </text>
                  {PRIVATE.map((id) => {
                    const h = colH[id as keyof typeof colH];
                    const el = box(
                      `${pi}-${ti}-${id}`,
                      id,
                      tx + 6,
                      y,
                      colW - 12,
                      h,
                      color,
                      t('diagram.perThread'),
                    );
                    y += h + GAP;
                    return el;
                  })}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
