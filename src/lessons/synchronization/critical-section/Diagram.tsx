import { useId } from 'react';
import { Hotspot } from '@/components/Hotspot';
import type { Localized } from '@/i18n/locales';
import { SECTION_IDS, SECTIONS, type SectionId } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const POS: Record<SectionId, { x: number; y: number; fill: string }> = {
  entry: { x: 20, y: 20, fill: 'rgb(var(--warn))' },
  critical: { x: 260, y: 20, fill: 'rgb(var(--err))' },
  exit: { x: 260, y: 160, fill: 'rgb(var(--accent))' },
  remainder: { x: 20, y: 160, fill: 'rgb(var(--ok))' },
};
// Compact enough that the smallest label (13.5) stays ≥ 10 px on a phone without scrolling
// (ARCHITECTURE §8, L-synchronization-05); capped in width so it does not grow on desktop.
const W = 180;
const H = 70;

export function LoopDiagram({
  selected,
  onSelect,
  t,
  tl,
}: {
  selected: SectionId | null;
  onSelect: (id: SectionId) => void;
  t: T;
  tl: (v: Localized) => string;
}) {
  const uid = useId();
  const marker = `${uid}-arrow`;
  const arrow = (d: string) => (
    <path
      d={d}
      fill="none"
      stroke="rgb(var(--muted))"
      strokeWidth={2}
      markerEnd={`url(#${marker})`}
    />
  );
  return (
    <svg
      viewBox="0 0 460 250"
      className="mx-auto block h-auto w-full max-w-[520px]"
      role="group"
      aria-label={t('loop.label')}
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill="rgb(var(--muted))" />
        </marker>
      </defs>
      {arrow('M200,55 L258,55')}
      {arrow('M350,90 L350,158')}
      {arrow('M258,195 L202,195')}
      {arrow('M110,160 L110,92')}
      {SECTION_IDS.map((id) => {
        const p = POS[id];
        const on = selected === id;
        return (
          <Hotspot
            key={id}
            id={id}
            label={tl(SECTIONS[id].name)}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={(v) => onSelect(v as SectionId)}
          >
            <rect
              x={p.x}
              y={p.y}
              width={W}
              height={H}
              rx={10}
              fill={p.fill}
              fillOpacity={on ? 0.35 : 0.16}
              stroke={p.fill}
              strokeWidth={on ? 3 : 1.5}
            />
            <text
              x={p.x + W / 2}
              y={p.y + 31}
              textAnchor="middle"
              fontSize={16}
              fontWeight={700}
              fill="rgb(var(--text))"
            >
              {tl(SECTIONS[id].name)}
            </text>
            {id === 'critical' && (
              <text
                x={p.x + W / 2}
                y={p.y + 53}
                textAnchor="middle"
                fontSize={13.5}
                fill="rgb(var(--muted))"
              >
                {t('loop.shared')}
              </text>
            )}
          </Hotspot>
        );
      })}
    </svg>
  );
}
