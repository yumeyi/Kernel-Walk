import { useId } from 'react';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { useMediaQuery } from '@/components/scrollLayout';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Wide and phone geometry of the pointer graph. A phone gets a 340-wide viewBox drawn about 1:1
 * with larger text (10 px floor, ARCHITECTURE §8) and the column titles as wrapping HTML above
 * it, instead of a 640-wide graph that scrolled the inode column out of view.
 */
const WIDE = {
  w: 640,
  fd: { x: 14, w: 150 },
  en: { x: 240, w: 160, h: 28, step: 38 },
  in: { x: 470, w: 156, h: 32, step: 44 },
  font: 9.5,
  info: 8.5,
  titles: true,
};
const NARROW = {
  w: 340,
  fd: { x: 2, w: 84 },
  en: { x: 100, w: 120, h: 32, step: 42 },
  in: { x: 234, w: 104, h: 32, step: 44 },
  font: 11,
  info: 10.5,
  titles: false,
};

/** Three columns: descriptor tables → system open-file table → inodes, with SVG pointer graph above. */
export function Stage({ state, prev, t }: { state: State; prev?: State; t: T }) {
  const arrowId = useId();
  const narrow = useMediaQuery('(max-width: 639px)');
  const L = narrow ? NARROW : WIDE;
  const fdEnd = L.fd.x + L.fd.w;
  // curve handles shrink with the gap between columns
  const k = narrow ? 0.25 : 1;
  const enC = L.en.x + L.en.w / 2;
  const enEnd = L.en.x + L.en.w;
  const inC = L.in.x + L.in.w / 2;
  const top = L.titles ? 30 : 8;
  const color = (entry: number) => procFill(entry - 1);
  const nameOf = (ino: number) => state.inodes.find((n) => n.ino === ino)?.name ?? '';

  // Compute positions for SVG 3-column pointer diagram
  const fdRows: { pid: number; fd: number; entry: number; y: number }[] = [];
  let fy = top;
  for (const p of state.procs) {
    for (const d of p.fds) {
      fdRows.push({ pid: p.pid, fd: d.fd, entry: d.entry, y: fy });
      fy += 28;
    }
    if (p.fds.length === 0) fy += 24;
  }
  const entryPos = new Map<number, number>();
  state.entries.forEach((e, i) => entryPos.set(e.id, top + i * L.en.step));
  const inodePos = new Map<number, number>();
  state.inodes.forEach((n, i) => inodePos.set(n.ino, top + i * L.in.step));
  const svgH = Math.max(
    118,
    fy + 10,
    top + state.entries.length * L.en.step + 14,
    top + state.inodes.length * L.in.step + 14,
  );

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg border border-border bg-surface p-2">
        {!L.titles && (
          <div
            className="mb-1 grid gap-x-2 text-center text-[11px] leading-tight font-bold text-muted"
            style={{ gridTemplateColumns: `${L.fd.w}fr ${L.en.w}fr ${L.in.w}fr` }}
            aria-hidden="true"
          >
            <span>{t('col.procs')}</span>
            <span>{t('col.entries')}</span>
            <span>{t('col.inodes')}</span>
          </div>
        )}
        <svg
          viewBox={`0 0 ${L.w} ${svgH}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t('col.entries')}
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
          {L.titles && (
            <>
              <text
                x={L.fd.x + L.fd.w / 2}
                y={16}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="rgb(var(--muted))"
              >
                {t('col.procs')}
              </text>
              <text
                x={enC}
                y={16}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="rgb(var(--muted))"
              >
                {t('col.entries')}
              </text>
              <text
                x={inC}
                y={16}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="rgb(var(--muted))"
              >
                {t('col.inodes')}
              </text>
            </>
          )}

          {fdRows.map((r) => {
            const ey = entryPos.get(r.entry);
            if (ey === undefined) return null;
            return (
              <path
                key={`fd-${r.pid}-${r.fd}`}
                d={`M ${fdEnd} ${r.y + 11} C ${fdEnd + 34 * k} ${r.y + 11}, ${L.en.x - 36 * k} ${ey + 14}, ${L.en.x - 2} ${ey + 14}`}
                fill="none"
                stroke={color(r.entry)}
                strokeWidth={2}
                markerEnd={`url(#${arrowId})`}
              />
            );
          })}
          {state.entries.map((e) => {
            const ey = entryPos.get(e.id)!;
            const iy = inodePos.get(e.ino);
            if (iy === undefined) return null;
            return (
              <path
                key={`en-${e.id}`}
                d={`M ${enEnd} ${ey + 14} C ${enEnd + 30 * k} ${ey + 14}, ${L.in.x - 36 * k} ${iy + 16}, ${L.in.x - 2} ${iy + 16}`}
                fill="none"
                stroke={color(e.id)}
                strokeWidth={state.touched === e.id ? 2.6 : 1.8}
                markerEnd={`url(#${arrowId})`}
              />
            );
          })}
          {fdRows.map((r) => (
            <g key={`nfd-${r.pid}-${r.fd}`}>
              <rect
                x={L.fd.x}
                y={r.y}
                width={L.fd.w}
                height={22}
                rx={5}
                fill="rgb(var(--surface-2))"
                stroke={color(r.entry)}
                strokeWidth={1.6}
              />
              <text
                x={L.fd.x + L.fd.w / 2}
                y={r.y + 15}
                textAnchor="middle"
                fontSize={L.info}
                fontWeight={600}
                fill="rgb(var(--text))"
              >
                {/* i18n-ok: “pid: fd” notation */}
                {r.pid}: fd {r.fd} → #{r.entry}
              </text>
            </g>
          ))}
          {state.entries.map((e) => {
            const ey = entryPos.get(e.id)!;
            return (
              <g key={`ne-${e.id}`}>
                <rect
                  x={L.en.x}
                  y={ey}
                  width={L.en.w}
                  height={L.en.h}
                  rx={6}
                  fill="rgb(var(--surface-2))"
                  stroke={state.touched === e.id ? 'rgb(var(--accent))' : color(e.id)}
                  strokeWidth={state.touched === e.id ? 2.4 : 1.6}
                />
                <text
                  x={enC}
                  y={ey + 13}
                  textAnchor="middle"
                  fontSize={L.font}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  #{e.id} ({nameOf(e.ino)})
                </text>
                <text
                  x={enC}
                  y={ey + L.en.h - 5}
                  textAnchor="middle"
                  fontSize={L.info}
                  fill="rgb(var(--muted))"
                >
                  {t('svg.entry', { off: e.offset, refs: e.refs })}
                </text>
              </g>
            );
          })}
          {state.inodes.map((n) => {
            const iy = inodePos.get(n.ino)!;
            return (
              <g key={`ni-${n.ino}`}>
                <rect
                  x={L.in.x}
                  y={iy}
                  width={L.in.w}
                  height={L.in.h}
                  rx={6}
                  fill="rgb(var(--surface-2))"
                  stroke="rgb(var(--border))"
                  strokeWidth={1.5}
                />
                <text
                  x={inC}
                  y={iy + 14}
                  textAnchor="middle"
                  fontSize={L.font}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {n.name} (#{n.ino})
                </text>
                <text
                  x={inC}
                  y={iy + 27}
                  textAnchor="middle"
                  fontSize={L.info}
                  fill="rgb(var(--muted))"
                >
                  {t('svg.inode', { opens: n.opens, size: n.size })}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <section aria-label={t('col.procs')} className="flex flex-col gap-2">
          <h3 className="label m-0">{t('col.procs')}</h3>
          {state.procs.map((p) => (
            <div key={p.pid} className="rounded-lg border border-border bg-surface px-3 py-2">
              <p className="m-0 mb-1 text-xs font-semibold">{t('proc.title', { pid: p.pid })}</p>
              {p.fds.length === 0 ? (
                <p className="m-0 text-xs text-muted">{t('proc.empty')}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {p.fds.map((d) => {
                    const prevFd = prev?.procs
                      .find((x) => x.pid === p.pid)
                      ?.fds.find((x) => x.fd === d.fd);
                    const fdNew = prev !== undefined && prevFd?.entry !== d.entry;
                    return (
                      <li
                        key={d.fd}
                        className={`rounded border-l-4 bg-surface-2 px-2 py-0.5 font-mono text-xs ${delta(fdNew)}`}
                        style={{ borderLeftColor: color(d.entry) }}
                      >
                        {t('fd.label', { fd: d.fd, entry: d.entry })}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </section>
        <section aria-label={t('col.entries')} className="flex flex-col gap-2">
          <h3 className="label m-0">{t('col.entries')}</h3>
          {state.entries.length === 0 && (
            <p className="m-0 text-xs text-muted">{t('entry.empty')}</p>
          )}
          {state.entries.map((e) => {
            const pe = prev?.entries.find((x) => x.id === e.id);
            const ch = prev !== undefined && (pe?.offset !== e.offset || pe?.refs !== e.refs);
            return (
              <div
                key={e.id}
                className={`rounded-lg border-2 bg-surface px-3 py-2 ${
                  state.touched === e.id ? 'ring-2 ring-accent' : ''
                } ${delta(ch)}`}
                style={{ borderColor: color(e.id) }}
              >
                <p className="m-0 text-xs font-semibold">{t('entry.title', { id: e.id })}</p>
                <p className="m-0 text-xs tabular-nums">
                  {t('entry.detail', { offset: e.offset, n: e.refs })}
                </p>
                <p className="m-0 text-xs text-muted">→ {nameOf(e.ino)}</p>
              </div>
            );
          })}
        </section>
        <section aria-label={t('col.inodes')} className="flex flex-col gap-2">
          <h3 className="label m-0">{t('col.inodes')}</h3>
          {state.inodes.map((n) => (
            <div
              key={n.ino}
              className={`rounded-lg border border-border bg-surface px-3 py-2 ${delta(changed(prev, state, (s) => s.inodes.find((x) => x.ino === n.ino)?.opens))}`}
            >
              <p className="m-0 text-xs font-semibold">
                {n.name} <span className="font-mono text-muted">(ino {n.ino})</span>
              </p>
              <p className="m-0 text-xs">{t('inode.detail', { size: n.size, n: n.opens })}</p>
            </div>
          ))}
        </section>
      </div>
      <DeltaLegend />
    </div>
  );
}
