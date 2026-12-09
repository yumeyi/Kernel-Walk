import { useId } from 'react';
import { useMediaQuery } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { group, type Input, type Location } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Wide and phone geometry. A phone gets a 340-wide viewBox drawn about 1:1 (10 px floor,
 * ARCHITECTURE §8): the four inode slots in a 2 × 2 grid and narrower hop boxes, instead of a
 * 600-wide tree that scrolled and shrank its labels to 6 px.
 */
const WIDE = {
  w: 600,
  slot: (i: number) => ({ x: 30 + i * 140, y: 24, w: 120 }),
  chainY: 82,
  box: 108,
  leaf: 108,
  gap: 18,
  font: 10,
  small: 8.5,
  chainFont: 9.5,
};
const NARROW = {
  w: 340,
  slot: (i: number) => ({ x: 4 + (i % 2) * 168, y: 22 + Math.floor(i / 2) * 40, w: 164 }),
  chainY: 110,
  box: 70,
  // the data block's number can be 11 digits (#15,258,789,062): its box is wider (Fix16 L-U23-01)
  leaf: 94,
  gap: 10,
  font: 11,
  small: 10.5,
  chainFont: 10.5,
};

export function InodeTreeSvg({
  input,
  fanout,
  loc,
  t,
}: {
  input: Input;
  fanout: bigint;
  loc: Location;
  t: T;
}) {
  const arrowId = useId();
  const { withColon } = useI18n();
  const G = useMediaQuery('(max-width: 639px)') ? NARROW : WIDE;
  const W = G.w;
  const mid = W / 2;
  const cy = G.chainY;
  const H = cy + 80;
  const lv = loc.level;
  const activeColor = lv === 'beyond' ? 'rgb(var(--err))' : 'rgb(var(--accent))';
  const slots: {
    id: 'direct' | 'single' | 'double' | 'triple';
    label: string;
    sub: string;
  }[] = [
    {
      id: 'direct',
      label: t('level.direct'),
      sub: input.direct > 0 ? `0..${input.direct - 1}` : '—',
    },
    { id: 'single', label: t('level.single'), sub: `×${group(fanout)}` },
    { id: 'double', label: t('level.double'), sub: t('svg.levels', { n: 2 }) },
    { id: 'triple', label: t('level.triple'), sub: t('svg.levels', { n: 3 }) },
  ];

  const hops =
    lv === 'direct'
      ? []
      : lv === 'single'
        ? [`[${loc.path[0] ?? 0}]`]
        : lv === 'double'
          ? [`[${loc.path[0] ?? 0}]`, `[${loc.path[1] ?? 0}]`]
          : lv === 'triple'
            ? [`[${loc.path[0] ?? 0}]`, `[${loc.path[1] ?? 0}]`, `[${loc.path[2] ?? 0}]`]
            : [];
  // the hop chain below: index blocks, then the data block; the arrow from the inode slot
  // points at its first box
  const chain = [...hops, `#${group(loc.block)}`];
  const totalW = (chain.length - 1) * (G.box + G.gap) + G.leaf;
  const startX = Math.max(W === WIDE.w ? 20 : 3, (W - totalW) / 2);
  const arrowX = lv === 'beyond' ? mid : startX + (chain.length === 1 ? G.leaf : G.box) / 2;

  return (
    <div className="rounded-lg border border-border bg-surface p-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        role="img"
        aria-label={t('svg.label')}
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
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={activeColor} />
          </marker>
        </defs>
        {/* Inode root slots */}
        <text
          x={mid}
          y={14}
          textAnchor="middle"
          fontSize={G.font}
          fontWeight={700}
          fill="rgb(var(--muted))"
        >
          {t('svg.inodeBlock', { k: group(loc.block) })}
        </text>
        {slots.map((s, i) => {
          const on = lv === s.id;
          const { x, y, w } = G.slot(i);
          const cx = x + w / 2;
          return (
            <g key={s.id}>
              <rect
                x={x}
                y={y}
                width={w}
                height={34}
                rx={6}
                fill={on ? 'rgb(var(--accent) / 0.14)' : 'rgb(var(--surface-2))'}
                stroke={on ? activeColor : 'rgb(var(--border))'}
                strokeWidth={on ? 2.2 : 1.2}
              />
              <text
                x={cx}
                y={y + 15}
                textAnchor="middle"
                fontSize={G.font}
                fontWeight={700}
                fill="rgb(var(--text))"
              >
                {s.label}
              </text>
              <text
                x={cx}
                y={y + 28}
                textAnchor="middle"
                fontSize={G.small}
                fill="rgb(var(--muted))"
              >
                {s.sub}
              </text>
              {on && (
                <line
                  x1={cx}
                  y1={y + 34}
                  x2={arrowX}
                  y2={cy - 2}
                  stroke={activeColor}
                  strokeWidth={2}
                  markerEnd={`url(#${arrowId})`}
                />
              )}
            </g>
          );
        })}

        {/* Hop chain + target data block */}
        {lv === 'beyond' ? (
          <g>
            <rect
              x={mid - 110}
              y={cy + 8}
              width={220}
              height={36}
              rx={6}
              fill="rgb(var(--err) / 0.14)"
              stroke="rgb(var(--err))"
              strokeWidth={2}
            />
            <text
              x={mid}
              y={cy + 30}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={700}
              fill="rgb(var(--err))"
            >
              {t('level.beyond')}
            </text>
          </g>
        ) : (
          chain.map((lbl, idx) => {
            const bx = startX + idx * (G.box + G.gap);
            const isLeaf = idx === chain.length - 1;
            const bw = isLeaf ? G.leaf : G.box;
            return (
              <g key={idx}>
                {idx > 0 && (
                  <line
                    x1={bx - G.gap}
                    y1={cy + 20}
                    x2={bx - 2}
                    y2={cy + 20}
                    stroke={activeColor}
                    strokeWidth={2}
                    markerEnd={`url(#${arrowId})`}
                  />
                )}
                <rect
                  x={bx}
                  y={cy}
                  width={bw}
                  height={38}
                  rx={6}
                  fill={isLeaf ? 'rgb(var(--ok) / 0.16)' : 'rgb(var(--surface-2))'}
                  stroke={isLeaf ? 'rgb(var(--ok))' : activeColor}
                  strokeWidth={2}
                />
                <text
                  x={bx + bw / 2}
                  y={cy + 17}
                  textAnchor="middle"
                  fontSize={G.chainFont}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {isLeaf ? t('svg.data') : t('svg.ptr', { n: idx + 1 })}
                </text>
                <text
                  x={bx + bw / 2}
                  y={cy + 31}
                  textAnchor="middle"
                  fontSize={G.chainFont}
                  fill="rgb(var(--muted))"
                >
                  {lbl}
                </text>
              </g>
            );
          })
        )}
        <text
          x={mid}
          y={H - 10}
          textAnchor="middle"
          fontSize={G.chainFont}
          fill="rgb(var(--muted))"
        >
          {withColon(t('m.reads'))}
          {lv === 'beyond' ? '—' : loc.reads}
        </text>
      </svg>
    </div>
  );
}
