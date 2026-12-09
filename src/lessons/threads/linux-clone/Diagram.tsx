import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import { FLAG_META, STRUCT_META, type CloneEvaluation, type StructId } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface Props {
  evaluation: CloneEvaluation;
  selected: StructId | null;
  onSelect: (id: StructId) => void;
  t: T;
  lang: 'en' | 'zh-TW';
}

const W = 640;
const H = 406;

const ROWS: readonly {
  id: 'mm' | 'fs' | 'files' | 'sighand';
  flag: 'vm' | 'fs' | 'files' | 'sighand';
}[] = [
  { id: 'mm', flag: 'vm' },
  { id: 'fs', flag: 'fs' },
  { id: 'files', flag: 'files' },
  { id: 'sighand', flag: 'sighand' },
];

/** SVG diagram showing Parent vs Child task_struct pointers to kernel resource descriptors. */
export function Diagram({ evaluation, selected, onSelect, t, lang }: Props) {
  const arrowId = useId();
  const arrowErrId = useId();
  const { flags, valid, einvalReasons, parentIds, childIds } = evaluation;

  const isRowInvalid = (id: 'mm' | 'fs' | 'files' | 'sighand') => {
    if (id === 'sighand' && einvalReasons.includes('sighand-needs-vm')) return true;
    if (id === 'mm' && einvalReasons.includes('sighand-needs-vm')) return true;
    // CLONE_THREAD needs CLONE_SIGHAND: mark the sighand row as well as the TGID header
    if (id === 'sighand' && einvalReasons.includes('thread-needs-sighand')) return true;
    return false;
  };
  // any rejected combination: clone() fails, so no child task is created (L-U05-08)
  const tgidInvalid = !valid;

  const rowColor = (id: 'mm' | 'fs' | 'files' | 'sighand', shared: boolean) => {
    if (isRowInvalid(id)) return 'rgb(var(--err))';
    return shared ? 'rgb(var(--accent))' : 'rgb(var(--ok))';
  };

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
        <marker
          id={arrowErrId}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="rgb(var(--err))" />
        </marker>
      </defs>

      {/* Parent task_struct header */}
      <g>
        <rect
          x={56}
          y={14}
          width={244}
          height={46}
          rx={8}
          fill="rgb(var(--surface-2))"
          stroke="rgb(var(--border))"
          strokeWidth={1.5}
        />
        <text
          x={178}
          y={34}
          textAnchor="middle"
          fontSize={12.5}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t('diagram.parent')}
        </text>
        <text
          x={178}
          y={50}
          textAnchor="middle"
          fontSize={10.5}
          className="font-mono"
          fill="rgb(var(--muted))"
        >
          {t('diagram.ids', parentIds)}
        </text>
      </g>

      {/* Child task_struct header (tgid Hotspot) */}
      <Hotspot
        id="tgid"
        label={`${STRUCT_META.tgid.title[lang]} — ${
          tgidInvalid
            ? t('diagram.notCreated')
            : flags.thread
              ? t('diagram.tgidShared', { tgid: childIds.tgid })
              : t('diagram.tgidNew', { tgid: childIds.tgid })
        }`}
        selected={selected === 'tgid'}
        dimmed={selected !== null && selected !== 'tgid'}
        onSelect={(id) => onSelect(id as StructId)}
      >
        <rect
          x={340}
          y={14}
          width={244}
          height={46}
          rx={8}
          fill={
            tgidInvalid
              ? 'rgb(var(--err) / 0.14)'
              : flags.thread
                ? 'rgb(var(--accent) / 0.14)'
                : 'rgb(var(--ok) / 0.12)'
          }
          stroke={
            tgidInvalid ? 'rgb(var(--err))' : flags.thread ? 'rgb(var(--accent))' : 'rgb(var(--ok))'
          }
          strokeWidth={selected === 'tgid' ? 3 : 1.5}
        />
        <text
          x={462}
          y={34}
          textAnchor="middle"
          fontSize={12.5}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t('diagram.child')}
        </text>
        <text
          x={462}
          y={50}
          textAnchor="middle"
          fontSize={10.5}
          className="font-mono"
          fill={tgidInvalid ? 'rgb(var(--err))' : 'rgb(var(--muted))'}
        >
          {tgidInvalid ? t('diagram.notCreated') : t('diagram.ids', childIds)}
        </text>
      </Hotspot>

      {/* Always-private per-task state (Registers, Stack, TID, Blocked signal mask) */}
      <Hotspot
        id="private"
        label={`${STRUCT_META.private.title[lang]} — ${t('diagram.privateSub')}`}
        selected={selected === 'private'}
        dimmed={selected !== null && selected !== 'private'}
        onSelect={(id) => onSelect(id as StructId)}
      >
        <rect
          x={56}
          y={68}
          width={244}
          height={44}
          rx={7}
          fill="rgb(var(--surface-2))"
          fillOpacity={selected === 'private' ? 0.9 : 0.6}
          stroke={selected === 'private' ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
          strokeDasharray="4 3"
          strokeWidth={selected === 'private' ? 2.5 : 1.25}
        />
        <rect
          x={340}
          y={68}
          width={244}
          height={44}
          rx={7}
          fill="rgb(var(--surface-2))"
          fillOpacity={selected === 'private' ? 0.9 : 0.6}
          stroke={selected === 'private' ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
          strokeDasharray="4 3"
          strokeWidth={selected === 'private' ? 2.5 : 1.25}
        />
        <text
          x={178}
          y={88}
          textAnchor="middle"
          fontSize={11}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t('diagram.privateBox')}
        </text>
        <text x={178} y={103} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
          {t('diagram.privateSub')}
        </text>
        <text
          x={462}
          y={88}
          textAnchor="middle"
          fontSize={11}
          fontWeight={600}
          fill="rgb(var(--text))"
        >
          {t('diagram.privateBox')}
        </text>
        <text x={462} y={103} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
          {t('diagram.privateSub')}
        </text>
      </Hotspot>

      {/* Left (Parent) and Right (Child) pointer rails */}
      <path d="M 56 37 L 32 37 L 32 358" fill="none" stroke="rgb(var(--muted))" strokeWidth={1.5} />
      <path
        d="M 584 37 L 608 37 L 608 358"
        fill="none"
        stroke={valid ? 'rgb(var(--muted))' : 'rgb(var(--err))'}
        strokeWidth={1.5}
      />

      {/* Four kernel resource structures */}
      {ROWS.map((row, idx) => {
        const y = 132 + idx * 66;
        const cy = y + 26;
        const shared = flags[row.flag];
        const on = selected === row.id;
        const invalid = isRowInvalid(row.id);
        const color = rowColor(row.id, shared);
        const meta = STRUCT_META[row.id];
        const flagName = FLAG_META[row.flag].cName;
        const badge = invalid
          ? t('diagram.einvalBadge')
          : shared
            ? t('diagram.sharedBadge')
            : row.id === 'mm'
              ? t('diagram.cowBadge')
              : t('diagram.copyBadge');
        const marker = invalid ? `url(#${arrowErrId})` : `url(#${arrowId})`;

        return (
          <g key={row.id}>
            {shared ? (
              <>
                <line
                  x1={32}
                  y1={cy}
                  x2={168}
                  y2={cy}
                  stroke={invalid ? 'rgb(var(--err))' : 'rgb(var(--muted))'}
                  strokeWidth={1.5}
                  markerEnd={marker}
                />
                <line
                  x1={608}
                  y1={cy}
                  x2={472}
                  y2={cy}
                  stroke={invalid ? 'rgb(var(--err))' : 'rgb(var(--muted))'}
                  strokeWidth={1.5}
                  markerEnd={marker}
                />
              </>
            ) : (
              <>
                <line
                  x1={32}
                  y1={cy}
                  x2={74}
                  y2={cy}
                  stroke="rgb(var(--muted))"
                  strokeWidth={1.5}
                  markerEnd={`url(#${arrowId})`}
                />
                <line
                  x1={608}
                  y1={cy}
                  x2={566}
                  y2={cy}
                  stroke={invalid ? 'rgb(var(--err))' : 'rgb(var(--muted))'}
                  strokeWidth={1.5}
                  markerEnd={marker}
                />
              </>
            )}

            <Hotspot
              id={row.id}
              label={t('hotspot.label', { title: meta.title[lang], flag: flagName, badge })}
              selected={on}
              dimmed={selected !== null && !on}
              onSelect={(id) => onSelect(id as StructId)}
            >
              {shared ? (
                <>
                  <rect
                    x={170}
                    y={y}
                    width={300}
                    height={52}
                    rx={7}
                    fill={color}
                    fillOpacity={on ? 0.28 : 0.14}
                    stroke={color}
                    strokeWidth={on ? 3 : 1.5}
                  />
                  <text
                    x={320}
                    y={y + 22}
                    textAnchor="middle"
                    fontSize={12.5}
                    fontWeight={600}
                    fill="rgb(var(--text))"
                  >
                    {meta.kernelName}
                  </text>
                  <text
                    x={320}
                    y={y + 40}
                    textAnchor="middle"
                    fontSize={10.5}
                    className="tabular-nums"
                    fill={invalid ? 'rgb(var(--err))' : 'rgb(var(--accent))'}
                  >
                    <tspan className="font-mono">{flagName}</tspan> · {badge}
                  </text>
                </>
              ) : (
                <>
                  <rect
                    x={76}
                    y={y}
                    width={216}
                    height={52}
                    rx={7}
                    fill={color}
                    fillOpacity={on ? 0.24 : 0.1}
                    stroke={color}
                    strokeWidth={on ? 3 : 1.5}
                  />
                  <rect
                    x={348}
                    y={y}
                    width={216}
                    height={52}
                    rx={7}
                    fill={color}
                    fillOpacity={on ? 0.24 : 0.1}
                    stroke={color}
                    strokeWidth={on ? 3 : 1.5}
                  />
                  <text
                    x={184}
                    y={y + 22}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill="rgb(var(--text))"
                  >
                    {meta.kernelName}
                  </text>
                  <text
                    x={184}
                    y={y + 40}
                    textAnchor="middle"
                    fontSize={10}
                    fill="rgb(var(--muted))"
                  >
                    {t('diagram.parentShort')}
                  </text>
                  <text
                    x={456}
                    y={y + 22}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill="rgb(var(--text))"
                  >
                    {meta.kernelName}
                  </text>
                  <text
                    x={456}
                    y={y + 40}
                    textAnchor="middle"
                    fontSize={10}
                    className="tabular-nums"
                    fill={invalid ? 'rgb(var(--err))' : 'rgb(var(--ok))'}
                  >
                    {badge} · <tspan className="font-mono">!{flagName}</tspan>
                  </text>
                </>
              )}
            </Hotspot>
          </g>
        );
      })}
    </svg>
  );
}
