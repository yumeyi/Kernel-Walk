import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import type { Localized } from '@/i18n/locales';
import {
  BURSTS,
  cpuShare,
  DECISION_INFO,
  DECISIONS,
  schedulesAt,
  type BurstId,
  type DecisionId,
  type TimelineSegment,
} from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
type TL = (v: Localized) => string;

const TEXT = 'rgb(var(--text))';
const MUTED = 'rgb(var(--muted))';

/* ---------- CPU–I/O bursts ---------- */

const BW = 640;
const X0 = 16;
const SCALE = (BW - X0 * 2) / 60;

export function BurstsDiagram({
  selected,
  onSelect,
  t,
  tl,
}: {
  selected: BurstId | null;
  onSelect: (id: BurstId) => void;
  t: T;
  tl: TL;
}) {
  const ids = Object.keys(BURSTS) as BurstId[];
  const rowH = 78;
  const H = 36 + ids.length * rowH + 30;
  return (
    <svg
      viewBox={`0 0 ${BW} ${H}`}
      className="block h-auto w-full"
      role="group"
      aria-label={t('bursts.diagram')}
    >
      {/* legend */}
      <rect
        x={X0}
        y={8}
        width={14}
        height={14}
        rx={3}
        fill="rgb(var(--accent))"
        fillOpacity={0.9}
      />
      <text x={X0 + 20} y={20} fontSize={12} fill={TEXT}>
        {t('bursts.cpu')}
      </text>
      <rect
        x={X0 + 120}
        y={8}
        width={14}
        height={14}
        rx={3}
        fill="rgb(var(--warn))"
        fillOpacity={0.55}
      />
      <text x={X0 + 140} y={20} fontSize={12} fill={TEXT}>
        {t('bursts.io')}
      </text>
      {ids.map((id, row) => {
        const p = BURSTS[id];
        const y = 36 + row * rowH;
        const on = selected === id;
        let x = X0;
        return (
          <Hotspot
            key={id}
            id={id}
            label={`${tl(p.name)} — ${t('bursts.share', { p: Math.round(cpuShare(p) * 100) })}`}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={(v) => onSelect(v as BurstId)}
          >
            <rect
              x={X0 - 6}
              y={y - 4}
              width={BW - X0 * 2 + 12}
              height={rowH - 10}
              rx={8}
              fill="rgb(var(--surface-2))"
              fillOpacity={on ? 1 : 0.5}
              stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
              strokeWidth={on ? 2.5 : 1}
            />
            {p.segments.map((s, i) => {
              const w = s.len * SCALE;
              const rect = (
                <g key={i}>
                  <rect
                    x={x}
                    y={y + 18}
                    width={Math.max(w - 1, 1)}
                    height={26}
                    rx={3}
                    fill={s.kind === 'cpu' ? 'rgb(var(--accent))' : 'rgb(var(--warn))'}
                    fillOpacity={s.kind === 'cpu' ? 0.9 : 0.55}
                  />
                  {w >= 16 && (
                    <text
                      x={x + w / 2}
                      y={y + 58}
                      textAnchor="middle"
                      fontSize={10.5}
                      fill={MUTED}
                      className="font-mono"
                    >
                      {s.len}
                    </text>
                  )}
                </g>
              );
              x += w;
              return rect;
            })}
            <text x={X0} y={y + 10} fontSize={12.5} fontWeight={600} fill={TEXT}>
              {tl(p.name)}
            </text>
            <text x={BW - X0} y={y + 10} fontSize={11.5} textAnchor="end" fill={MUTED}>
              {t('bursts.share', { p: Math.round(cpuShare(p) * 100) })}
            </text>
          </Hotspot>
        );
      })}
      <text x={BW - X0} y={H - 6} fontSize={10.5} textAnchor="end" fill={MUTED}>
        {t('bursts.axis')}
      </text>
    </svg>
  );
}

/* ---------- Process state diagram with the four scheduling decisions ---------- */

const NODES = {
  new: { x: 10, y: 70, w: 80 },
  ready: { x: 170, y: 70, w: 90 },
  running: { x: 350, y: 70, w: 100 },
  terminated: { x: 530, y: 70, w: 100 },
  waiting: { x: 260, y: 190, w: 100 },
} as const;
const NH = 44;

const EDGES: Record<DecisionId, { d: string; bx: number; by: number }> = {
  block: { d: 'M400,114 Q400,212 360,212', bx: 392, by: 180 },
  timeout: { d: 'M400,70 C400,6 215,6 215,70', bx: 307, by: 22 },
  wake: { d: 'M260,212 Q215,212 215,114', bx: 224, by: 180 },
  exit: { d: 'M450,92 L530,92', bx: 490, by: 92 },
};

export function StateDiagram({
  selected,
  preemptive,
  onSelect,
  t,
  tl,
}: {
  selected: DecisionId | null;
  preemptive: boolean;
  onSelect: (id: DecisionId) => void;
  t: T;
  tl: TL;
}) {
  const uid = useId();
  const arrow = `${uid}-arrow`;
  const arrowOn = `${uid}-arrow-on`;
  return (
    <svg
      viewBox="0 0 640 250"
      className="block h-auto w-full"
      role="group"
      aria-label={t('state.diagram')}
    >
      <defs>
        <marker
          id={arrow}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill={MUTED} />
        </marker>
        <marker
          id={arrowOn}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill="rgb(var(--accent))" />
        </marker>
      </defs>
      {/* plain edges */}
      <path
        d="M90,92 L170,92"
        stroke={MUTED}
        strokeWidth={1.5}
        fill="none"
        markerEnd={`url(#${arrow})`}
      />
      <text x={130} y={84} fontSize={10.5} textAnchor="middle" fill={MUTED}>
        {t('state.admit')}
      </text>
      <path
        d="M260,92 L350,92"
        stroke={MUTED}
        strokeWidth={1.5}
        fill="none"
        markerEnd={`url(#${arrow})`}
      />
      <text x={305} y={84} fontSize={10.5} textAnchor="middle" fill={MUTED}>
        {t('state.dispatch')}
      </text>
      {/* nodes */}
      {(Object.keys(NODES) as (keyof typeof NODES)[]).map((k) => {
        const n = NODES[k];
        const fill =
          k === 'running'
            ? 'rgb(var(--ok))'
            : k === 'ready'
              ? 'rgb(var(--accent))'
              : k === 'waiting'
                ? 'rgb(var(--warn))'
                : 'rgb(var(--muted))';
        return (
          <g key={k}>
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={NH}
              rx={8}
              fill={fill}
              fillOpacity={0.16}
              stroke={fill}
              strokeWidth={2}
            />
            <text
              x={n.x + n.w / 2}
              y={n.y + NH / 2 + 5}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill={TEXT}
            >
              {t(`state.${k}` as StringKey)}
            </text>
          </g>
        );
      })}
      {/* decision edges + numbered badges */}
      {DECISIONS.map((id) => {
        const e = EDGES[id];
        const info = DECISION_INFO[id];
        const on = selected === id;
        const sched = schedulesAt(id, preemptive);
        return (
          <g key={id}>
            <path
              d={e.d}
              fill="none"
              stroke={sched ? 'rgb(var(--accent))' : MUTED}
              strokeWidth={sched ? 2.5 : 1.5}
              strokeDasharray={sched ? undefined : '5 4'}
              markerEnd={`url(#${sched ? arrowOn : arrow})`}
            />
            <Hotspot
              id={id}
              label={
                t('state.transition', { n: info.n, name: tl(info.name) }) +
                ` — ${sched ? t('dec.schedules') : t('dec.skips')}`
              }
              selected={on}
              onSelect={(v) => onSelect(v as DecisionId)}
            >
              <circle
                cx={e.bx}
                cy={e.by}
                r={13}
                fill={sched ? 'rgb(var(--accent))' : 'rgb(var(--surface))'}
                stroke={sched ? 'rgb(var(--accent))' : MUTED}
                strokeWidth={on ? 4 : 1.5}
              />
              <text
                x={e.bx}
                y={e.by + 4.5}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                fill={sched ? 'rgb(var(--bg))' : TEXT}
                pointerEvents="none"
              >
                {info.n}
              </text>
            </Hotspot>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Timeline of one process ---------- */

const TW = 640;
const TX0 = 20;
const UNIT = (TW - TX0 * 2) / 16;

const KIND_STYLE = {
  ready: { fill: 'rgb(var(--accent))', opacity: 0.35 },
  dispatch: { fill: 'rgb(var(--muted))', opacity: 0.8 },
  run: { fill: 'rgb(var(--ok))', opacity: 0.85 },
} as const;

export function TimelineDiagram({
  segments,
  spans,
  arrival,
  t,
}: {
  segments: readonly TimelineSegment[];
  spans: readonly [number, number][];
  arrival: number;
  t: T;
}) {
  const H = 150;
  const trackY = 40;
  const trackH = 38;
  const x = (time: number) => TX0 + time * UNIT;
  return (
    <svg
      viewBox={`0 0 ${TW} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={t('tl.diagram')}
    >
      {/* legend */}
      {(['ready', 'dispatch', 'run'] as const).map((k, i) => (
        <g key={k} transform={`translate(${TX0 + [0, 200, 330][i]!}, 6)`}>
          <rect
            width={14}
            height={14}
            rx={3}
            fill={KIND_STYLE[k].fill}
            fillOpacity={KIND_STYLE[k].opacity}
          />
          <text x={20} y={12} fontSize={11.5} fill={TEXT}>
            {t(`tl.${k}` as StringKey)}
          </text>
        </g>
      ))}
      {segments.map((s, i) => (
        <rect
          key={i}
          x={x(s.start)}
          y={trackY}
          width={(s.end - s.start) * UNIT - 1}
          height={trackH}
          rx={3}
          fill={KIND_STYLE[s.kind].fill}
          fillOpacity={KIND_STYLE[s.kind].opacity}
        />
      ))}
      {/* arrival marker */}
      <path d={`M${x(arrival)},${trackY - 6} v${trackH + 12}`} stroke={TEXT} strokeWidth={2} />
      {/* axis */}
      <path d={`M${TX0},${trackY + trackH + 10} H${TW - TX0}`} stroke={MUTED} strokeWidth={1} />
      {Array.from({ length: 17 }, (_, i) => (
        <g key={i}>
          <path d={`M${x(i)},${trackY + trackH + 10} v4`} stroke={MUTED} />
          <text
            x={x(i)}
            y={trackY + trackH + 27}
            fontSize={10}
            textAnchor="middle"
            fill={MUTED}
            className="font-mono"
          >
            {i}
          </text>
        </g>
      ))}
      <text x={TW - TX0} y={H - 4} fontSize={10.5} textAnchor="end" fill={MUTED}>
        {t('tl.axis')}
      </text>
      {/* highlighted spans: thick bars above the track; a zero-length span is a point marker */}
      {spans.map(([a, b], i) =>
        a === b ? (
          <circle key={i} cx={x(a)} cy={trackY - 14} r={5} fill={TEXT} />
        ) : (
          <rect
            key={i}
            x={x(a)}
            y={trackY - 16}
            width={(b - a) * UNIT - 1}
            height={6}
            rx={3}
            fill={TEXT}
          />
        ),
      )}
    </svg>
  );
}
