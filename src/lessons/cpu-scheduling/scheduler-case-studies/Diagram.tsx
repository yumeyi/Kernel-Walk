import { Hotspot } from '@/components/Hotspot';
import { BANDS, type BandId, type CaseOs } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface Props {
  os: CaseOs;
  selected: BandId | null;
  activePrio: number;
  onSelect: (id: BandId) => void;
  t: T;
  lang: 'en' | 'zh-TW';
}

const BAND_TONES: Record<BandId, string> = {
  realtime: 'rgb(var(--warn))',
  variable: 'rgb(var(--accent))',
  'zero-page': 'rgb(var(--muted))',
  interrupt: 'rgb(var(--err))',
  rt: 'rgb(var(--warn))',
  sys: 'rgb(var(--ok))',
  'ts-ia': 'rgb(var(--accent))',
};

export function Diagram({ os, selected, activePrio, onSelect, t, lang }: Props) {
  const shown = BANDS.filter((b) => b.os === os);
  const W = 560;
  const rowH = 54;
  const gap = 10;
  const H = shown.length * (rowH + gap) + 16;

  const matchesPin = (id: BandId) => {
    if (os === 'windows') {
      if (id === 'realtime') return activePrio >= 16;
      if (id === 'variable') return activePrio >= 1 && activePrio <= 15;
      return activePrio === 0;
    }
    if (id === 'interrupt') return activePrio >= 160;
    if (id === 'rt') return activePrio >= 100 && activePrio <= 159;
    if (id === 'sys') return activePrio >= 60 && activePrio <= 99;
    return activePrio <= 59;
  };

  return (
    <svg
      role="group"
      aria-label={t('diagram.label')}
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full font-sans"
    >
      {shown.map((b, idx) => {
        const y = 10 + idx * (rowH + gap);
        const on = selected === b.id;
        const tone = BAND_TONES[b.id];
        const pinned = matchesPin(b.id);
        return (
          <Hotspot
            key={b.id}
            id={b.id}
            label={b.title[lang]}
            selected={on}
            dimmed={selected !== null && !on}
            onSelect={(id) => onSelect(id as BandId)}
          >
            <rect
              x={16}
              y={y}
              width={W - 32}
              height={rowH}
              rx={8}
              fill={tone}
              fillOpacity={on ? 0.28 : 0.13}
              stroke={tone}
              strokeWidth={on ? 3 : 1.5}
            />
            <text x={32} y={y + 23} fontSize={13} fontWeight={600} fill="rgb(var(--text))">
              {b.title[lang]}
            </text>
            <text x={32} y={y + 40} fontSize={11} fill="rgb(var(--muted))">
              {b.policy[lang]}
            </text>
            <text
              x={W - 28}
              y={y + 24}
              textAnchor="end"
              fontSize={12}
              fontWeight={600}
              className="font-mono"
              fill={tone}
            >
              {b.range}
            </text>
            {pinned && (
              <text
                x={W - 28}
                y={y + 41}
                textAnchor="end"
                fontSize={10.5}
                fontWeight={600}
                className="tabular-nums"
                fill="rgb(var(--text))"
              >
                {t('diagram.pin', { p: activePrio })}
              </text>
            )}
          </Hotspot>
        );
      })}
    </svg>
  );
}
