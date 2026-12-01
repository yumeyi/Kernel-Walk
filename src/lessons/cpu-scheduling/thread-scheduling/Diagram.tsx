import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import { procFill, procInk } from '@/components/procColor';
import type { RegionId, ScopeMode } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface Props {
  mode: ScopeMode;
  lwpCount: 1 | 2;
  selected: RegionId | null;
  onSelect: (id: RegionId) => void;
  t: T;
}

const W = 640;
const H = 376;

export function Diagram({ mode, lwpCount, selected, onSelect, t }: Props) {
  const arrowId = useId();
  const isPcs = mode === 'pcs';

  const select = (id: RegionId) => () => onSelect(id);
  const hl = (id: RegionId) => selected === id;
  const dim = (id: RegionId) => selected !== null && selected !== id;

  // User thread positions inside Process A (x=36..376) and Process B (x=426..604)
  const userThreadsA = [
    { label: 'T1', x: 56, idx: 0 },
    { label: 'T2', x: 162, idx: 1 },
    { label: 'T3', x: 268, idx: 2 },
  ];
  const userThreadB = { label: 'T4', x: 472, idx: 3 };

  // Kernel threads / LWPs
  const kernelA = isPcs
    ? lwpCount === 1
      ? [{ label: 'LWP A1', x: 150, idx: 0 }]
      : [
          { label: 'LWP A1', x: 90, idx: 0 },
          { label: 'LWP A2', x: 230, idx: 1 },
        ]
    : [
        { label: 'K1', x: 56, idx: 0 },
        { label: 'K2', x: 162, idx: 1 },
        { label: 'K3', x: 268, idx: 2 },
      ];
  const kernelB = isPcs ? [{ label: 'LWP B1', x: 468, idx: 3 }] : [{ label: 'K4', x: 472, idx: 3 }];

  return (
    <svg
      role="group"
      aria-label={t('diagram.label')}
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full font-sans"
    >
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="rgb(var(--muted))" />
        </marker>
      </defs>

      {/* Tier backdrops */}
      <rect
        x={12}
        y={8}
        width={616}
        height={154}
        rx={10}
        fill="rgb(var(--surface-2))"
        opacity={0.5}
      />
      <text x={22} y={24} fontSize={10.5} fontWeight={600} fill="rgb(var(--muted))">
        {t('diagram.userTier')}
      </text>

      <rect
        x={12}
        y={172}
        width={616}
        height={124}
        rx={10}
        fill="rgb(var(--surface-2))"
        opacity={0.5}
      />
      <text x={22} y={188} fontSize={10.5} fontWeight={600} fill="rgb(var(--muted))">
        {t('diagram.kernelTier')}
      </text>

      <rect
        x={12}
        y={306}
        width={616}
        height={62}
        rx={10}
        fill="rgb(var(--surface-2))"
        opacity={0.5}
      />
      <text x={22} y={322} fontSize={10.5} fontWeight={600} fill="rgb(var(--muted))">
        {t('diagram.cpuTier')}
      </text>

      {/* Process A & Process B user-space boundaries */}
      <rect
        x={28}
        y={32}
        width={356}
        height={120}
        rx={8}
        fill="none"
        stroke="rgb(var(--border))"
        strokeDasharray="5 3"
        strokeWidth={1.5}
      />
      <text x={40} y={48} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
        {t('diagram.procA')}
      </text>

      <rect
        x={404}
        y={32}
        width={210}
        height={120}
        rx={8}
        fill="none"
        stroke="rgb(var(--border))"
        strokeDasharray="5 3"
        strokeWidth={1.5}
      />
      <text x={416} y={48} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
        {t('diagram.procB')}
      </text>

      {/* Tier 1: User threads */}
      <Hotspot
        id="user-threads"
        label={`${t('diagram.procA')} / ${t('diagram.procB')}`}
        selected={hl('user-threads')}
        dimmed={dim('user-threads')}
        onSelect={select('user-threads')}
      >
        {[...userThreadsA, userThreadB].map((th) => (
          <g key={th.label}>
            <rect
              x={th.x}
              y={56}
              width={86}
              height={30}
              rx={6}
              fill={procFill(th.idx)}
              stroke={hl('user-threads') ? 'rgb(var(--text))' : 'none'}
              strokeWidth={2}
            />
            <text
              x={th.x + 43}
              y={75}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              fill={procInk(th.idx)}
            >
              {th.label}
            </text>
          </g>
        ))}
      </Hotspot>

      {/* Tier 1b: PCS scheduler or 1:1 pass-through */}
      <Hotspot
        id="pcs-sched"
        label={isPcs ? t('diagram.pcsSched') : t('diagram.scsPass')}
        selected={hl('pcs-sched')}
        dimmed={dim('pcs-sched')}
        onSelect={select('pcs-sched')}
      >
        <rect
          x={44}
          y={104}
          width={324}
          height={38}
          rx={6}
          fill={isPcs ? 'rgb(var(--accent) / 0.16)' : 'rgb(var(--surface))'}
          stroke={isPcs ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
          strokeDasharray={isPcs ? undefined : '4 3'}
          strokeWidth={hl('pcs-sched') ? 3 : 1.5}
        />
        <text
          x={206}
          y={121}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {isPcs ? t('diagram.pcsSched') : t('diagram.scsPass')}
        </text>
        <text x={206} y={135} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
          {isPcs ? t('diagram.pcsSub') : t('diagram.scsSub')}
        </text>
      </Hotspot>

      {/* Arrows user threads -> PCS box or straight down */}
      {userThreadsA.map((th) => (
        <line
          key={`u-${th.label}`}
          x1={th.x + 43}
          y1={86}
          x2={th.x + 43}
          y2={103}
          stroke="rgb(var(--muted))"
          strokeWidth={1.5}
          markerEnd={`url(#${arrowId})`}
        />
      ))}

      {/* Arrows from Process A PCS/passthrough to LWPs/Kthreads */}
      {kernelA.map((k, idx) => (
        <line
          key={`a-k-${k.label}`}
          x1={isPcs ? (kernelA.length === 1 ? 206 : idx === 0 ? 136 : 276) : k.x + 43}
          y1={142}
          x2={k.x + 43}
          y2={195}
          stroke="rgb(var(--muted))"
          strokeWidth={1.5}
          markerEnd={`url(#${arrowId})`}
        />
      ))}

      {/* Arrow from Process B T4 directly down to LWP B1 / K4 */}
      <line
        x1={userThreadB.x + 43}
        y1={86}
        x2={kernelB[0]!.x + 43}
        y2={195}
        stroke="rgb(var(--muted))"
        strokeWidth={1.5}
        markerEnd={`url(#${arrowId})`}
      />

      {/* Tier 2a: LWPs / Kernel threads */}
      <Hotspot
        id="lwps"
        label={t('diagram.lwpsTitle')}
        selected={hl('lwps')}
        dimmed={dim('lwps')}
        onSelect={select('lwps')}
      >
        {[...kernelA, ...kernelB].map((k) => (
          <g key={k.label}>
            <rect
              x={k.x}
              y={197}
              width={86}
              height={30}
              rx={6}
              fill="rgb(var(--ok) / 0.16)"
              stroke="rgb(var(--ok))"
              strokeWidth={hl('lwps') ? 3 : 1.5}
            />
            <text
              x={k.x + 43}
              y={216}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight={600}
              fill="rgb(var(--text))"
            >
              {k.label}
            </text>
          </g>
        ))}
      </Hotspot>

      {/* Arrows LWPs -> Global kernel scheduler */}
      {[...kernelA, ...kernelB].map((k) => (
        <line
          key={`k-s-${k.label}`}
          x1={k.x + 43}
          y1={227}
          x2={k.x + 43}
          y2={244}
          stroke="rgb(var(--muted))"
          strokeWidth={1.5}
          markerEnd={`url(#${arrowId})`}
        />
      ))}

      {/* Tier 2b: Global Kernel SCS Scheduler */}
      <Hotspot
        id="kernel-sched"
        label={t('diagram.kernelSched')}
        selected={hl('kernel-sched')}
        dimmed={dim('kernel-sched')}
        onSelect={select('kernel-sched')}
      >
        <rect
          x={44}
          y={246}
          width={552}
          height={40}
          rx={7}
          fill="rgb(var(--accent) / 0.16)"
          stroke="rgb(var(--accent))"
          strokeWidth={hl('kernel-sched') ? 3 : 1.5}
        />
        <text
          x={320}
          y={263}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t('diagram.kernelSched')}
        </text>
        <text x={320} y={279} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
          {t('diagram.kernelSub')}
        </text>
      </Hotspot>

      {/* Arrows Kernel scheduler -> CPUs */}
      <line
        x1={210}
        y1={286}
        x2={210}
        y2={326}
        stroke="rgb(var(--muted))"
        strokeWidth={1.5}
        markerEnd={`url(#${arrowId})`}
      />
      <line
        x1={430}
        y1={286}
        x2={430}
        y2={326}
        stroke="rgb(var(--muted))"
        strokeWidth={1.5}
        markerEnd={`url(#${arrowId})`}
      />

      {/* Tier 3: Hardware CPUs */}
      <Hotspot
        id="cpus"
        label={t('diagram.cpus')}
        selected={hl('cpus')}
        dimmed={dim('cpus')}
        onSelect={select('cpus')}
      >
        {[
          { label: 'CPU 0', x: 140 },
          { label: 'CPU 1', x: 360 },
        ].map((c) => (
          <g key={c.label}>
            <rect
              x={c.x}
              y={328}
              width={140}
              height={32}
              rx={6}
              fill="rgb(var(--surface))"
              stroke={hl('cpus') ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
              strokeWidth={hl('cpus') ? 3 : 1.5}
            />
            <text
              x={c.x + 70}
              y={348}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              className="font-mono"
              fill="rgb(var(--text))"
            >
              {c.label}
            </text>
          </g>
        ))}
      </Hotspot>
    </svg>
  );
}
