import { useId } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { useMediaQuery } from '@/components/scrollLayout';
import { DISK, extentsOf, type AllocState, type FileRec } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const fileColor = (name: string) => (name.charCodeAt(0) - 65 + 8) % 8;

export function DiskGrid({ state, t }: { state: AllocState; t: T }) {
  const patternId = useId();
  // A phone shows 4 columns × 8 rows drawn about 1:1 instead of 8 × 4 scaled to half size, so the
  // block numbers stay at 10 px or more (ARCHITECTURE §8).
  const narrow = useMediaQuery('(max-width: 639px)');
  const cols = narrow ? 4 : DISK.columns;
  const rows = DISK.blocks / cols;
  const CW = 74;
  const CH = 46;
  const G = 4;
  const W = cols * (CW + G);
  const H = rows * (CH + G);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={t('disk.label', { n: DISK.blocks })}
    >
      <defs>
        <pattern
          id={patternId}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="rgb(var(--surface))" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="rgb(var(--border))" strokeWidth="3" />
        </pattern>
      </defs>
      {state.cells.map((c, i) => {
        const x = (i % cols) * (CW + G);
        const y = Math.floor(i / cols) * (CH + G);
        const hit = state.path.indexOf(i);
        let fill = `url(#${patternId})`;
        let ink = 'rgb(var(--muted))';
        let label = '';
        if (c.kind === 'data') {
          const idx = fileColor(c.file);
          fill = procFill(idx);
          ink = procInk(idx);
          label = `${c.file}${c.logical}`;
        } else if (c.kind === 'index') {
          const idx = fileColor(c.file);
          fill = procFill(idx);
          ink = procInk(idx);
          label = `${c.file} ${t('disk.index')}`;
        } else if (c.kind === 'fat') {
          fill = 'rgb(var(--muted))';
          ink = 'rgb(var(--ink-on-dark))';
          label = t('disk.fat');
        } else if (c.kind === 'other') {
          fill = 'rgb(var(--surface-2))';
          label = t('disk.other');
        }
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={CW}
              height={CH}
              rx={5}
              fill={fill}
              stroke={hit >= 0 ? 'rgb(var(--text))' : 'rgb(var(--border))'}
              strokeWidth={hit >= 0 ? 3.5 : 1}
            />
            <text
              x={x + 5}
              y={y + 12}
              fontSize={narrow ? 10 : 9}
              fill={ink}
              className="font-mono"
              opacity={0.85}
            >
              {i}
            </text>
            <text
              x={x + CW / 2}
              y={y + CH / 2 + 8}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fill={ink}
            >
              {label}
            </text>
            {hit >= 0 && (
              <g>
                <circle cx={x + CW - 11} cy={y + 11} r={9} fill="rgb(var(--text))" />
                <text
                  x={x + CW - 11}
                  y={y + 15}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill="rgb(var(--bg))"
                >
                  {hit + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function describe(f: FileRec, state: AllocState, t: T): string {
  const first = f.blocks[0]!;
  switch (state.method) {
    case 'contiguous':
      return t('files.contiguous', { start: first, length: f.blocks.length });
    case 'extent':
      return t('files.extent', {
        n: f.fragments,
        list: extentsOf(f.blocks)
          .map((e) => `(${e.start}, ${e.length})`)
          .join(' '),
      });
    case 'linked':
      return t('files.linked', { first, last: f.blocks[f.blocks.length - 1]! });
    case 'fat':
      return t('files.fat', { first, length: f.blocks.length });
    case 'indexed':
      return t('files.indexed', { index: f.indexBlock ?? 0, n: f.blocks.length });
  }
}

export function Directory({ state, t }: { state: AllocState; t: T }) {
  return (
    <div>
      <p className="label mb-1">{t('files.title')}</p>
      {state.files.length === 0 ? (
        <span className="text-xs text-muted">{t('files.none')}</span>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-xs">
          {state.files.map((f) => (
            <li
              key={f.name}
              className="flex flex-wrap items-center gap-2 rounded border border-border px-2 py-1"
            >
              <span
                className="rounded px-1.5 py-0.5 font-mono font-semibold"
                style={{
                  background: procFill(fileColor(f.name)),
                  color: procInk(fileColor(f.name)),
                }}
              >
                {f.name}
              </span>
              <span>{describe(f, state, t)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
