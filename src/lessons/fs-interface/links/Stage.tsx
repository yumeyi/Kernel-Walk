import { useId } from 'react';
import { delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { useMediaQuery } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { follow, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Wide and phone geometry of the directory → inode diagram. On a phone the same three columns
 * use a 340-wide viewBox drawn about 1:1, so its smallest text stays at 10 px (ARCHITECTURE §8)
 * instead of a 600-wide diagram scrolling the inode column out of view.
 */
const WIDE = {
  w: 600,
  ex: 14,
  ew: 170,
  inX: 410,
  inW: 176,
  inH: 28,
  font: 10,
  small: 9,
  info: 8.5,
  // hard link curve control points and end, symlink loop reach, dangling line end
  c1: 280,
  c2: 310,
  loop: 260,
  dangle: 240,
};
const NARROW = {
  w: 340,
  ex: 4,
  ew: 120,
  inX: 212,
  inW: 124,
  inH: 30,
  font: 11,
  small: 10.5,
  info: 10.5,
  c1: 165,
  c2: 172,
  loop: 168,
  dangle: 150,
};

export function Stage({ state, prev, t }: { state: State; prev?: State; t: T }) {
  const arrowId = useId();
  const { withColon } = useI18n();
  const L = useMediaQuery('(max-width: 639px)') ? NARROW : WIDE;
  const eEnd = L.ex + L.ew;
  const inC = L.inX + L.inW / 2;
  const r = state.result;
  const entryY = new Map(state.entries.map((e, i) => [e.name, 26 + i * 32]));
  const inodeY = new Map(state.inodes.map((n, i) => [n.ino, 26 + i * 38]));
  const svgH = Math.max(
    112,
    26 + Math.max(state.entries.length * 32, state.inodes.length * 38) + 12,
  );

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg border border-border bg-surface p-2">
        <svg
          viewBox={`0 0 ${L.w} ${svgH}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t('dir.title')}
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
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--muted))" />
            </marker>
          </defs>
          <text
            x={L.ex + L.ew / 2}
            y={16}
            textAnchor="middle"
            fontSize={L.font}
            fontWeight={700}
            fill="rgb(var(--muted))"
          >
            {t('dir.title')}
          </text>
          <text
            x={inC}
            y={16}
            textAnchor="middle"
            fontSize={L.font}
            fontWeight={700}
            fill="rgb(var(--muted))"
          >
            {t('inode.title')}
          </text>

          {state.entries.map((e) => {
            const sy = entryY.get(e.name)! + 12;
            if (e.kind === 'hard') {
              const iy = (inodeY.get(e.ino) ?? 26) + 14;
              const col = procFill(e.ino - 101);
              return (
                <path
                  key={`eh-${e.name}`}
                  d={`M ${eEnd} ${sy} C ${L.c1} ${sy}, ${L.c2} ${iy}, ${L.inX - 2} ${iy}`}
                  fill="none"
                  stroke={col}
                  strokeWidth={state.touched.includes(e.name) ? 2.6 : 1.8}
                  markerEnd={`url(#${arrowId})`}
                />
              );
            }
            const dangling = follow(state, e.name).outcome !== 'ok';
            const ty = entryY.get(e.target);
            if (ty !== undefined) {
              const my = ty + 12;
              return (
                <path
                  key={`es-${e.name}`}
                  d={`M ${eEnd} ${sy} C ${L.loop} ${sy}, ${L.loop} ${my}, ${eEnd + 2} ${my}`}
                  fill="none"
                  stroke={dangling ? 'rgb(var(--err))' : 'rgb(var(--accent))'}
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                  markerEnd={`url(#${arrowId})`}
                />
              );
            }
            return (
              <g key={`ed-${e.name}`}>
                <line
                  x1={eEnd}
                  y1={sy}
                  x2={L.dangle}
                  y2={sy}
                  stroke="rgb(var(--err))"
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                />
                <text
                  x={L.dangle + 8}
                  y={sy + 4}
                  fontSize={L.font}
                  fontWeight={700}
                  fill="rgb(var(--err))"
                >
                  ✗ {e.target}
                </text>
              </g>
            );
          })}

          {state.entries.map((e) => {
            const y = entryY.get(e.name)!;
            const dangling = e.kind === 'sym' && follow(state, e.name).outcome !== 'ok';
            const touched = state.touched.includes(e.name);
            return (
              <g key={`de-${e.name}`}>
                <rect
                  x={L.ex}
                  y={y}
                  width={L.ew}
                  height={24}
                  rx={5}
                  fill="rgb(var(--surface-2))"
                  stroke={
                    touched
                      ? 'rgb(var(--accent))'
                      : dangling
                        ? 'rgb(var(--warn))'
                        : e.kind === 'hard'
                          ? procFill(e.ino - 101)
                          : 'rgb(var(--border))'
                  }
                  strokeWidth={touched ? 2.2 : 1.5}
                  strokeDasharray={e.kind === 'sym' ? '4 2' : undefined}
                />
                <text
                  x={L.ex + 10}
                  y={y + 16}
                  fontSize={L.font}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {e.name}
                </text>
                <text
                  x={eEnd - 8}
                  y={y + 16}
                  textAnchor="end"
                  fontSize={L.small}
                  fill="rgb(var(--muted))"
                >
                  {e.kind === 'hard' ? `→ #${e.ino}` : `⇝ ${e.target}`}
                </text>
              </g>
            );
          })}

          {state.inodes.map((n) => {
            const y = inodeY.get(n.ino)!;
            return (
              <g key={`in-${n.ino}`}>
                <rect
                  x={L.inX}
                  y={y}
                  width={L.inW}
                  height={L.inH}
                  rx={6}
                  fill="rgb(var(--surface-2))"
                  stroke={procFill(n.ino - 101)}
                  strokeWidth={1.6}
                />
                <text
                  x={inC}
                  y={y + 12}
                  textAnchor="middle"
                  fontSize={L.font}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {t('svg.inode', { ino: n.ino })}
                </text>
                <text
                  x={inC}
                  y={y + L.inH - 5}
                  textAnchor="middle"
                  fontSize={L.info}
                  fill="rgb(var(--muted))"
                >
                  {t('svg.inodeInfo', { links: n.links, v: n.version })}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <section aria-label={t('dir.title')} className="flex flex-col gap-1.5">
          <h3 className="label m-0">{t('dir.title')}</h3>
          {state.entries.length === 0 && <p className="m-0 text-xs text-muted">{t('dir.empty')}</p>}
          {state.entries.map((e) => {
            // a broken symbolic link either names nothing (dangling, ENOENT) or loops (ELOOP)
            const outcome = e.kind === 'sym' ? follow(state, e.name).outcome : 'ok';
            const dangling = outcome !== 'ok';
            const pe = prev?.entries.find((x) => x.name === e.name);
            const ch =
              prev !== undefined &&
              (!pe ||
                pe.kind !== e.kind ||
                (e.kind === 'hard' && pe.kind === 'hard' && pe.ino !== e.ino) ||
                (e.kind === 'sym' && pe.kind === 'sym' && pe.target !== e.target));
            return (
              <div
                key={e.name}
                className={`flex flex-wrap items-center gap-2 rounded-lg border-2 bg-surface px-3 py-1.5 ${
                  state.touched.includes(e.name) ? 'ring-2 ring-accent' : ''
                } ${dangling ? 'border-dashed border-warn' : ''} ${delta(ch)}`}
                style={e.kind === 'hard' ? { borderColor: procFill(e.ino - 101) } : undefined}
              >
                <span className="font-mono font-semibold">{e.name}</span>
                <span className={e.kind === 'hard' ? 'font-mono text-xs' : 'text-xs'}>
                  {e.kind === 'hard'
                    ? t('dir.hard', { ino: e.ino })
                    : t('dir.sym', { target: e.target })}
                </span>
                {dangling && (
                  <span className="text-xs text-warn">
                    {t(outcome === 'loop' ? 'dir.loop' : 'dir.dangling')}
                  </span>
                )}
              </div>
            );
          })}
          {r && (
            <p className="m-0 mt-1 text-xs">
              <strong>{withColon(t('result.title'))}</strong>
              {r.name} ⇒{' '}
              {r.outcome === 'ok'
                ? t('result.ok', { ino: r.ino ?? 0, version: r.version ?? 0 })
                : t(`result.${r.outcome}` as StringKey)}
            </p>
          )}
        </section>
        <section aria-label={t('inode.title')} className="flex flex-col gap-1.5">
          <h3 className="label m-0">{t('inode.title')}</h3>
          {state.inodes.length === 0 && (
            <p className="m-0 text-xs text-muted">{t('inode.empty')}</p>
          )}
          {state.inodes.map((i) => {
            const pi = prev?.inodes.find((x) => x.ino === i.ino);
            const ch = prev !== undefined && (pi?.links !== i.links || pi?.version !== i.version);
            return (
              <div key={i.ino} className={`rounded-lg bg-surface-2 px-3 py-1.5 ${delta(ch)}`}>
                <p className="m-0 flex items-center gap-2 font-mono text-xs font-semibold">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: procFill(i.ino - 101) }}
                  />
                  #{i.ino}
                </p>
                <p className="m-0 text-xs">
                  {t('inode.detail', { links: i.links, version: i.version })}
                </p>
              </div>
            );
          })}
        </section>
      </div>
      <DeltaLegend />
    </div>
  );
}
