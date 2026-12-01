import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import { tokenSeconds } from './timing';
import {
  BOXES,
  BUS_Y,
  CPU_PARTS,
  KERNEL_IDS,
  LAYER_BANDS,
  PROC_IDS,
  RAM_IDS,
  USER_LANE_Y,
  VIEW,
  pathD,
  type CompId,
  type Layer,
  type ProcId,
} from '@/system/components';
import type { Cell, CpuMode, ProcStatus, SystemState, Tone } from '@/system/engine';
import type { StringKey } from '@/system/strings';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useMediaQuery } from '@/components/scrollLayout';
import { KIND_COLOR } from './colors';
import { FIT_MIN, fitFont } from './fit';
import { componentName } from './names';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const STATUS_COLOR: Record<ProcStatus, string> = {
  absent: 'rgb(var(--muted))',
  new: 'rgb(var(--accent))',
  running: 'rgb(var(--ok))',
  ready: 'rgb(var(--accent))',
  waiting: 'rgb(var(--warn))',
  terminated: 'rgb(var(--muted))',
};
const MODE_COLOR: Record<CpuMode, string> = {
  off: 'rgb(var(--muted))',
  firmware: 'rgb(var(--warn))',
  user: 'rgb(var(--ok))',
  kernel: 'rgb(var(--accent))',
  idle: 'rgb(var(--muted))',
  guest: 'rgb(var(--badge-explorer))',
};
const TONE: Record<Tone, string> = {
  muted: 'rgb(var(--muted))',
  ok: 'rgb(var(--ok))',
  warn: 'rgb(var(--warn))',
  accent: 'rgb(var(--accent))',
};

function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

const LAYERS: Layer[] = ['user', 'kernel', 'hw'];

/** Contiguous path runs inside one CPU box (core ↔ its parts), drawn above the CPU background. */
function intraCpuRuns(
  cpuId: 'cpu0' | 'cpu1',
  path: readonly CompId[],
): { sub: CompId[]; atEnd: boolean }[] {
  const isIntra = (c: CompId) => c === cpuId || c.startsWith(`${cpuId}.`);
  const runs: { sub: CompId[]; atEnd: boolean }[] = [];
  let i = 0;
  while (i < path.length) {
    if (!isIntra(path[i]!)) {
      i++;
      continue;
    }
    let j = i + 1;
    while (j < path.length && isIntra(path[j]!)) j++;
    if (j - i >= 2) {
      runs.push({ sub: path.slice(i, j), atEnd: j === path.length });
    }
    i = j;
  }
  return runs;
}

/**
 * Mobile layout (ARCHITECTURE §8): on a phone the 1000-unit diagram keeps its smallest label
 * (`FIT_MIN`) at 10 px and scrolls sideways in a ScrollArea; wider screens keep the 720 px floor.
 */
const PHONE_QUERY = '(max-width: 639px)';
const PHONE_MIN_WIDTH = minWidthFor(VIEW.w, FIT_MIN);
const DESKTOP_MIN_WIDTH = 720;

/** The machine diagram for one step. Renders `state` only. */
export function Stage({
  state,
  stepKey,
  speed = 1,
  selectedComp,
  onSelectComp,
  t,
}: {
  state: SystemState;
  stepKey: string | number;
  /** Player speed; the travelling dot must arrive before the next step at any speed. */
  speed?: number;
  selectedComp?: CompId | null;
  onSelectComp?: (id: CompId) => void;
  t: T;
}) {
  const markerId = useId().replace(/:/g, '');
  const phone = useMediaQuery(PHONE_QUERY);
  const reduced = usePrefersReducedMotion();
  const active = new Set(state.active);
  const msg = state.message;
  const d = msg ? pathD(msg.path) : '';

  const name = (id: CompId) => componentName(state, id, t);
  const cellText = (c: Cell) => t(c.text, c.params as Record<string, string | number>);

  // SVG groups cannot show a CSS outline reliably, so keyboard focus draws its own ring.
  const [focused, setFocused] = useState<CompId | null>(null);
  const compInteract = (id: CompId) =>
    onSelectComp
      ? {
          role: 'button' as const,
          tabIndex: 0,
          'aria-label': name(id),
          'aria-pressed': selectedComp === id,
          onClick: () => onSelectComp(id),
          onFocus: (e: FocusEvent<SVGGElement>) => {
            let visible = true;
            try {
              visible = e.currentTarget.matches(':focus-visible');
            } catch {
              // Older engines without :focus-visible: always show the ring.
            }
            if (visible) setFocused(id);
          },
          onBlur: () => setFocused((f) => (f === id ? null : f)),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onSelectComp(id);
            }
          },
          className: 'cursor-pointer outline-none focus-visible:opacity-90',
        }
      : {};

  const selectedRing = (id: CompId, rx = 8) => {
    const selected = selectedComp === id;
    if (!selected && focused !== id) return null;
    const b = BOXES[id];
    return (
      <rect
        x={b.x - 3}
        y={b.y - 3}
        width={b.w + 6}
        height={b.h + 6}
        rx={rx + 3}
        fill="none"
        stroke={selected ? 'rgb(var(--text))' : 'rgb(var(--accent))'}
        strokeWidth={selected ? 2 : 3}
        strokeDasharray={selected ? '4 3' : undefined}
        pointerEvents="none"
      />
    );
  };

  const frame = (id: CompId, opts: { rx?: number; fill?: string; thin?: boolean } = {}) => {
    const b = BOXES[id];
    const on = active.has(id);
    return (
      <rect
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        rx={opts.rx ?? 8}
        fill={opts.fill ?? 'rgb(var(--surface))'}
        stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
        strokeWidth={on ? 3 : opts.thin ? 1 : 1.5}
        style={{ transition: 'stroke 200ms' }}
      />
    );
  };
  const title = (id: CompId, dy: number, anchor: 'middle' | 'start' = 'middle', size = 17) => {
    const b = BOXES[id];
    return (
      <text
        x={anchor === 'middle' ? b.x + b.w / 2 : b.x + 12}
        y={b.y + dy}
        textAnchor={anchor}
        className="fill-text font-semibold"
        style={{ fontSize: fitFont(name(id), b.w - 20, size) }}
      >
        {name(id)}
      </text>
    );
  };
  /** Status line under a title, from the component's cell (if any). */
  const status = (id: CompId, dy: number, size = 15) => {
    const c = state.cells[id];
    if (!c) return null;
    const b = BOXES[id];
    return (
      <text
        x={b.x + b.w / 2}
        y={b.y + dy}
        textAnchor="middle"
        fill={TONE[c.tone]}
        style={{ fontSize: fitFont(cellText(c), b.w - 16, size) }}
      >
        {cellText(c)}
      </text>
    );
  };

  const proc = (id: ProcId, index: number) => {
    const b = BOXES[id];
    const p = state.procs[id];
    if (p.status === 'absent') return null;
    const gone = p.status === 'terminated';
    return (
      <g key={id} opacity={gone ? 0.6 : 1} {...compInteract(id)}>
        {frame(id)}
        {selectedRing(id)}
        <rect x={b.x} y={b.y} width={8} height={b.h} rx={4} fill={`rgb(var(--p${index + 1}))`} />
        <text
          x={b.x + 18}
          y={b.y + 28}
          className="fill-text font-semibold"
          style={{ fontSize: fitFont(name(id), b.w - 30, 17) }}
        >
          {name(id)}
        </text>
        <circle cx={b.x + 24} cy={b.y + 52} r={6} fill={STATUS_COLOR[p.status]} />
        {(() => {
          const st =
            gone || p.status === 'new'
              ? t(`status.${p.status}`)
              : `${t(`status.${p.status}`)} · ${t('status.on', { n: p.cpu })}`;
          return (
            <text
              x={b.x + 36}
              y={b.y + 57}
              className="fill-text"
              style={{ fontSize: fitFont(st, b.w - 44, 15) }}
            >
              {st}
            </text>
          );
        })()}
      </g>
    );
  };

  const cpu = (i: 0 | 1) => {
    const id: 'cpu0' | 'cpu1' = `cpu${i}`;
    const b = BOXES[id];
    const c = state.cpus[i]!;
    const color = MODE_COLOR[c.mode];
    const trailRuns = state.trail.flatMap((p, ti) =>
      intraCpuRuns(id, p).map((r, ri) => ({ key: `${ti}-${ri}`, ...r })),
    );
    const msgRuns = msg ? intraCpuRuns(id, msg.path) : [];
    return (
      <g key={id} opacity={c.mode === 'off' ? 0.6 : 1}>
        <g {...compInteract(id)}>
          {frame(id)}
          {selectedRing(id)}
          {title(id, 22, 'start')}
          <rect
            x={b.x + 12}
            y={b.y + 30}
            width={b.w - 24}
            height={22}
            rx={11}
            fill={color}
            opacity={0.15}
          />
          <text
            x={b.x + b.w / 2}
            y={b.y + 46}
            textAnchor="middle"
            className="font-semibold"
            fill={color}
            style={{ fontSize: fitFont(t(`mode.${c.mode}`), b.w - 32, 15) }}
          >
            {t(`mode.${c.mode}`)}
          </text>
          <text
            x={b.x + 12}
            y={b.y + 70}
            className="fill-text"
            style={{ fontSize: fitFont(`▶ ${t(c.running)}`, b.w - 24, 15) }}
          >
            ▶ {t(c.running)}
          </text>
        </g>
        {(trailRuns.length > 0 || msgRuns.length > 0) && (
          <g aria-hidden="true" pointerEvents="none">
            {trailRuns.map((r) => (
              <path
                key={r.key}
                d={pathD(r.sub)}
                fill="none"
                stroke="rgb(var(--muted))"
                strokeOpacity={0.3}
                strokeWidth={2}
              />
            ))}
            {msg &&
              msgRuns.map((r, ri) => (
                <path
                  key={`msg-${ri}`}
                  d={pathD(r.sub)}
                  fill="none"
                  stroke={KIND_COLOR[msg.kind]}
                  strokeWidth={3.5}
                  strokeDasharray={msg.kind === 'data' ? '8 5' : undefined}
                  markerEnd={r.atEnd ? `url(#${markerId}-${msg.kind})` : undefined}
                  data-intra-message={msg.kind}
                />
              ))}
          </g>
        )}
        {CPU_PARTS.map((part) => {
          const pid = `${id}.${part}` as CompId;
          const pb = BOXES[pid];
          const on = active.has(pid);
          return (
            <g key={pid} {...compInteract(pid)}>
              <rect
                x={pb.x}
                y={pb.y}
                width={pb.w}
                height={pb.h}
                rx={4}
                fill={on ? 'rgb(var(--accent) / 0.15)' : 'rgb(var(--surface-2))'}
                stroke={on ? 'rgb(var(--accent))' : 'none'}
                strokeWidth={2}
              />
              {selectedRing(pid, 4)}
              <text
                x={pb.x + pb.w / 2}
                y={pb.y + 17}
                textAnchor="middle"
                className={on ? 'fill-text font-semibold' : 'fill-muted'}
                style={{ fontSize: 12 }}
              >
                {t(`part.${part}`)}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  const ramRegion = (id: CompId) => {
    const b = BOXES[id];
    const on = active.has(id);
    const c = state.cells[id];
    return (
      <g key={id} {...compInteract(id)}>
        <rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={6}
          fill="rgb(var(--surface-2))"
          stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
          strokeWidth={on ? 2.5 : 1}
        />
        {selectedRing(id, 6)}
        <text
          x={b.x + b.w / 2}
          y={b.y + 30}
          textAnchor="middle"
          className="fill-text font-semibold"
          style={{ fontSize: fitFont(name(id), b.w - 10, 14) }}
        >
          {name(id)}
        </text>
        {c && (
          <text
            x={b.x + b.w / 2}
            y={b.y + 58}
            textAnchor="middle"
            fill={TONE[c.tone]}
            style={{ fontSize: fitFont(cellText(c), b.w - 10, 14) }}
          >
            {cellText(c)}
          </text>
        )}
      </g>
    );
  };

  const device = (id: CompId) => (
    <g key={id} opacity={active.has(id) || state.cells[id] ? 1 : 0.7} {...compInteract(id)}>
      {frame(id)}
      {selectedRing(id)}
      {title(id, state.cells[id] ? 28 : 42, 'middle', 16)}
      {status(id, 54, 14)}
    </g>
  );

  return (
    <ScrollArea label={t('stage.scroll')} minWidth={phone ? PHONE_MIN_WIDTH : DESKTOP_MIN_WIDTH}>
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        role={onSelectComp ? 'group' : 'img'}
        aria-label={t('stage.label')}
        className="block w-full"
      >
        <defs>
          {(['control', 'data', 'interrupt'] as const).map((k) => (
            <marker
              key={k}
              id={`${markerId}-${k}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" fill={KIND_COLOR[k]} />
            </marker>
          ))}
        </defs>

        {/* Layer bands */}
        {LAYERS.map((l) => (
          <g key={l}>
            <rect
              x={4}
              y={LAYER_BANDS[l].y}
              width={VIEW.w - 8}
              height={LAYER_BANDS[l].h}
              rx={10}
              fill="rgb(var(--surface-2))"
              opacity={0.55}
            />
            <text x={16} y={LAYER_BANDS[l].y + 18} className="fill-muted text-[14px] font-semibold">
              {t(`layer.${l}`)}
            </text>
          </g>
        ))}
        <line
          x1={12}
          x2={VIEW.w - 12}
          y1={USER_LANE_Y - 2}
          y2={USER_LANE_Y - 2}
          stroke="rgb(var(--muted))"
          strokeDasharray="6 5"
        />
        <text
          x={VIEW.w - 16}
          y={USER_LANE_Y - 7}
          textAnchor="end"
          className="fill-muted text-[13px]"
        >
          {t('boundary')}
        </text>

        {/* Interconnect */}
        <rect
          x={BOXES.bus.x}
          y={BOXES.bus.y}
          width={BOXES.bus.w}
          height={BOXES.bus.h}
          rx={4}
          fill="rgb(var(--border))"
        />
        <text x={655} y={BUS_Y + 28} textAnchor="middle" className="fill-muted text-[14px]">
          {t('comp.bus')}
        </text>

        {/* Routes taken in earlier steps, then the current one (all under the boxes) */}
        <g fill="none" stroke="rgb(var(--muted))" strokeOpacity={0.3} strokeWidth={2}>
          {state.trail.map((p, i) => (
            <path key={i} d={pathD(p)} />
          ))}
        </g>
        {msg && (
          <path
            d={d}
            fill="none"
            stroke={KIND_COLOR[msg.kind]}
            strokeWidth={3.5}
            strokeDasharray={msg.kind === 'data' ? '8 5' : undefined}
            markerEnd={`url(#${markerId}-${msg.kind})`}
            data-message={msg.kind}
          />
        )}

        {/* User space */}
        {PROC_IDS.map((id, i) => proc(id, i))}

        {/* Kernel */}
        {KERNEL_IDS.map((id) => (
          <g key={id} {...compInteract(id)}>
            {frame(id)}
            {selectedRing(id)}
            <text
              x={BOXES[id].x + BOXES[id].w / 2}
              y={BOXES[id].y + BOXES[id].h / 2 + 5}
              textAnchor="middle"
              className="fill-text font-semibold"
              style={{ fontSize: fitFont(name(id), BOXES[id].w - 12, 16) }}
            >
              {name(id)}
            </text>
          </g>
        ))}

        {/* Hardware */}
        {cpu(0)}
        {state.cores === 2 && cpu(1)}
        <g>
          <g {...compInteract('ram')}>
            {frame('ram')}
            {selectedRing('ram')}
            {title('ram', 24, 'start', 15)}
          </g>
          {RAM_IDS.map(ramRegion)}
        </g>
        <g {...compInteract('intc')}>
          {frame('intc')}
          {selectedRing('intc')}
          {title('intc', 26, 'middle', 15)}
          <text
            x={BOXES.intc.x + BOXES.intc.w / 2}
            y={BOXES.intc.y + 50}
            textAnchor="middle"
            className="fill-muted font-mono text-[13px]"
          >
            I/O APIC
          </text>
        </g>
        {(['keyboard', 'display', 'firmware', 'nic', 'disk'] as const).map(device)}

        {/* The travelling message: restarts on every step (key); static at the end with reduced motion */}
        {msg &&
          (reduced ? (
            <EndDot d={d} color={KIND_COLOR[msg.kind]} />
          ) : (
            <Token key={stepKey} d={d} color={KIND_COLOR[msg.kind]} durS={tokenSeconds(speed)} />
          ))}
      </svg>
    </ScrollArea>
  );
}

/**
 * A dot that travels along the path once. SMIL timing starts at document load, so the animation
 * is created with begin="indefinite" and started explicitly when the step mounts.
 */
function Token({ d, color, durS }: { d: string; color: string; durS: number }) {
  const ref = useRef<SVGAnimateMotionElement>(null);
  useLayoutEffect(() => {
    ref.current?.beginElement?.();
  }, []);
  return (
    <circle r={9} fill={color} stroke="rgb(var(--surface))" strokeWidth={3} data-token="">
      <animateMotion ref={ref} begin="indefinite" dur={`${durS}s`} fill="freeze" path={d} />
    </circle>
  );
}

/** With reduced motion the token simply sits at the destination. */
function EndDot({ d, color }: { d: string; color: string }) {
  const m = /([\d.]+),([\d.]+)$/.exec(d);
  if (!m) return null;
  return (
    <circle
      cx={Number(m[1])}
      cy={Number(m[2])}
      r={9}
      fill={color}
      stroke="rgb(var(--surface))"
      strokeWidth={3}
      data-token=""
    />
  );
}
