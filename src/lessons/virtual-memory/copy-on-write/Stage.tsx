import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useId } from 'react';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { FRAMES, PAGES, usedFrames, type CowState, type Pid } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Table({ pid, state, prev, t }: { pid: Pid; state: CowState; prev?: CowState; t: T }) {
  const table = state[pid];
  const prevTable = prev?.[pid];
  return (
    <div className="rounded border border-border p-2">
      <p className="label mb-1">{t('pt.title', { pid })}</p>
      {!table ? (
        <p className="m-0 text-xs text-muted">{t('pt.none')}</p>
      ) : (
        <table className="w-full border-collapse text-xs" aria-label={t('pt.title', { pid })}>
          <thead>
            <tr className="text-left text-muted">
              <th className="py-0.5 pr-1 font-medium">{t('pt.page')}</th>
              <th className="py-0.5 pr-1 font-medium">{t('pt.frame')}</th>
              <th className="py-0.5 font-medium">{t('pt.perm')}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: PAGES }, (_, p) => {
              const e = table[p]!;
              const pe = prevTable?.[p];
              const rowChanged =
                prev !== undefined &&
                (pe?.mapped !== e.mapped ||
                  pe?.frame !== e.frame ||
                  pe?.writable !== e.writable ||
                  pe?.cow !== e.cow);
              const on = state.focus?.pid === pid && state.focus.page === p;
              const bad = on && state.stage === 'segv';
              return (
                <tr
                  key={p}
                  aria-current={on ? 'true' : undefined}
                  className={`border-t border-border/60 ${
                    bad ? 'bg-err/15' : on ? 'bg-accent/15 font-semibold' : ''
                  } ${delta(rowChanged)}`}
                >
                  <td className="py-0.5 pr-1 font-mono">{p}</td>
                  <td className="py-0.5 pr-1 font-mono">{e.mapped ? e.frame : '—'}</td>
                  <td className="py-0.5">
                    {bad && (
                      <span className="mr-1 rounded bg-err/25 px-1 font-semibold">
                        {t('pt.segv')}
                      </span>
                    )}
                    {e.mapped ? (
                      <>
                        <span className="font-mono">{e.writable ? t('pt.rw') : t('pt.ro')}</span>
                        {e.cow && (
                          <span className="ml-1 rounded bg-warn/25 px-1">{t('pt.cow')}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted">{t('pt.untouched')}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function Stage({ state, prev, t }: { state: CowState; prev?: CowState; t: T }) {
  const arrowId = useId();
  const owners = Array.from({ length: FRAMES }, () => [] as string[]);
  for (const pid of ['A', 'B'] as const)
    state[pid]?.forEach((e, p) => {
      if (e.mapped) owners[e.frame!]!.push(`${pid}${p}`);
    });

  const pyA = (p: number) => 28 + p * 24 + 9;
  const pyF = (f: number) => 18 + f * 20 + 8;

  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      {/* smallest label 10.5 units: ≥ 10 px on a phone, scrolling below this width (§8) */}
      <ScrollArea
        label={t('diagram.label')}
        minWidth={minWidthFor(600, 10.5)}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox="0 0 600 184"
          className="block h-auto w-full"
          role="img"
          aria-label={t('diagram.label')}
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
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--ok))" />
            </marker>
          </defs>
          <text
            x={66}
            y={16}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('pt.title', { pid: 'A' })}
          </text>
          <text
            x={300}
            y={12}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('mem.title')}
          </text>
          <text
            x={534}
            y={16}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill={state.B ? 'rgb(var(--text))' : 'rgb(var(--muted))'}
          >
            {t('pt.title', { pid: 'B' })}
          </text>

          {/* Copy source -> new frame arc */}
          {state.from !== null && state.to !== null && state.from !== state.to && (
            <path
              d={`M 366 ${pyF(state.from)} C 400 ${pyF(state.from)}, 400 ${pyF(state.to)}, 366 ${pyF(state.to)}`}
              fill="none"
              stroke="rgb(var(--ok))"
              strokeWidth={2}
              markerEnd={`url(#${arrowId})`}
            />
          )}

          {/* Lines A -> Frames and B -> Frames */}
          {state.A?.map((e, p) => {
            if (!e.mapped || e.frame === null) return null;
            const focus = state.focus?.pid === 'A' && state.focus.page === p;
            const stroke = e.cow
              ? 'rgb(var(--warn))'
              : e.writable
                ? procFill(0)
                : 'rgb(var(--muted))';
            return (
              <path
                key={`la-${p}`}
                d={`M 122 ${pyA(p)} C 175 ${pyA(p)}, 185 ${pyF(e.frame)}, 234 ${pyF(e.frame)}`}
                fill="none"
                stroke={stroke}
                strokeWidth={focus ? 2.6 : e.cow ? 2 : 1.4}
                strokeDasharray={e.cow ? '4 2' : undefined}
              />
            );
          })}
          {state.B?.map((e, p) => {
            if (!e.mapped || e.frame === null) return null;
            const focus = state.focus?.pid === 'B' && state.focus.page === p;
            const stroke = e.cow
              ? 'rgb(var(--warn))'
              : e.writable
                ? procFill(1)
                : 'rgb(var(--muted))';
            return (
              <path
                key={`lb-${p}`}
                d={`M 478 ${pyA(p)} C 425 ${pyA(p)}, 415 ${pyF(e.frame)}, 366 ${pyF(e.frame)}`}
                fill="none"
                stroke={stroke}
                strokeWidth={focus ? 2.6 : e.cow ? 2 : 1.4}
                strokeDasharray={e.cow ? '4 2' : undefined}
              />
            );
          })}

          {/* Page slots A & B */}
          {Array.from({ length: PAGES }, (_, p) => {
            const eA = state.A?.[p];
            const eB = state.B?.[p];
            const fA = state.focus?.pid === 'A' && state.focus.page === p;
            const fB = state.focus?.pid === 'B' && state.focus.page === p;
            return (
              <g key={p}>
                <rect
                  x={14}
                  y={28 + p * 24}
                  width={108}
                  height={18}
                  rx={4}
                  fill="rgb(var(--surface-2))"
                  stroke={
                    fA && state.stage === 'segv'
                      ? 'rgb(var(--err))'
                      : fA
                        ? 'rgb(var(--accent))'
                        : 'rgb(var(--border))'
                  }
                  strokeWidth={fA ? 2 : 1}
                />
                <text
                  x={22}
                  y={28 + p * 24 + 12.5}
                  fontSize={10.5}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  A{p}
                </text>
                <text
                  x={114}
                  y={28 + p * 24 + 12.5}
                  textAnchor="end"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                >
                  {eA?.mapped
                    ? `${eA.writable ? 'rw' : 'ro'}${eA.cow ? '·CoW' : ''} → F${eA.frame}`
                    : '—'}
                </text>

                <rect
                  x={478}
                  y={28 + p * 24}
                  width={108}
                  height={18}
                  rx={4}
                  fill="rgb(var(--surface-2))"
                  stroke={
                    fB && state.stage === 'segv'
                      ? 'rgb(var(--err))'
                      : fB
                        ? 'rgb(var(--accent))'
                        : 'rgb(var(--border))'
                  }
                  strokeWidth={fB ? 2 : 1}
                  opacity={state.B ? 1 : 0.35}
                />
                <text
                  x={486}
                  y={28 + p * 24 + 12.5}
                  fontSize={10.5}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                  opacity={state.B ? 1 : 0.45}
                >
                  B{p}
                </text>
                <text
                  x={578}
                  y={28 + p * 24 + 12.5}
                  textAnchor="end"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                  opacity={state.B ? 1 : 0.45}
                >
                  {eB?.mapped
                    ? `${eB.writable ? 'rw' : 'ro'}${eB.cow ? '·CoW' : ''} → F${eB.frame}`
                    : '—'}
                </text>
              </g>
            );
          })}

          {/* Physical frames */}
          {state.refs.map((r, f) => {
            const to = state.to === f;
            const from = state.from === f && state.to !== f;
            return (
              <g key={f}>
                <rect
                  x={234}
                  y={18 + f * 20}
                  width={132}
                  height={16}
                  rx={4}
                  fill={
                    to
                      ? 'rgb(var(--ok) / 0.18)'
                      : from
                        ? 'rgb(var(--warn) / 0.16)'
                        : r > 1
                          ? 'rgb(var(--accent) / 0.12)'
                          : 'rgb(var(--surface-2))'
                  }
                  stroke={
                    to
                      ? 'rgb(var(--ok))'
                      : from
                        ? 'rgb(var(--warn))'
                        : r > 1
                          ? 'rgb(var(--accent))'
                          : 'rgb(var(--border))'
                  }
                  strokeWidth={to || from ? 2 : 1}
                />
                <text
                  x={242}
                  y={18 + f * 20 + 11.5}
                  fontSize={10.5}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  F{f}
                </text>
                <text
                  x={300}
                  y={18 + f * 20 + 11.5}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                >
                  {r === 0 ? t('mem.free') : owners[f]!.join(' ')}
                </text>
                <text
                  x={360}
                  y={18 + f * 20 + 11.5}
                  textAnchor="end"
                  fontSize={10.5}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {r > 0 ? `×${r}` : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </ScrollArea>

      <div className="grid gap-3 sm:grid-cols-2">
        <Table pid="A" state={state} prev={prev} t={t} />
        <Table pid="B" state={state} prev={prev} t={t} />
      </div>
      <div>
        <p className="label mb-1">{t('mem.title')}</p>
        <ol className="m-0 grid list-none grid-cols-2 gap-1 p-0 text-xs sm:grid-cols-3">
          {state.refs.map((r, f) => {
            const to = state.to === f;
            const from = state.from === f && state.to !== f;
            return (
              <li
                key={f}
                className={`flex flex-wrap items-center gap-1 rounded border px-2 py-1 ${
                  to
                    ? 'border-ok bg-ok/15 font-semibold'
                    : from
                      ? 'border-warn bg-warn/15'
                      : 'border-border'
                } ${delta(changed(prev, state, (s) => s.refs[f]))}`}
              >
                <span className="font-mono text-muted">{f}</span>
                {r === 0 ? (
                  <span className="text-muted">{t('mem.free')}</span>
                ) : (
                  <>
                    <span className="font-mono">{owners[f]!.join(' ')}</span>
                    {to && (state.stage === 'copied' || state.stage === 'zero-filled') && (
                      <span className="rounded bg-ok/25 px-1">{t('mem.new')}</span>
                    )}
                    {from && <span className="rounded bg-warn/25 px-1">{t('mem.source')}</span>}
                    <span className="ml-auto font-mono">×{r}</span>
                    {r > 1 && <span className="rounded bg-accent/20 px-1">{t('mem.shared')}</span>}
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt className="text-muted">{t('st.faults')}</dt>
        <dd className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.stats.faults))}`}>
          {state.stats.faults}
        </dd>
        <dt className="text-muted">{t('st.copies')}</dt>
        <dd className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.stats.copies))}`}>
          {state.stats.copies}
        </dd>
        <dt className="text-muted">{t('st.zero')}</dt>
        <dd
          className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.stats.zeroFills))}`}
        >
          {state.stats.zeroFills}
        </dd>
        <dt className="text-muted">{t('st.used')}</dt>
        <dd
          className={`m-0 font-semibold ${delta(changed(prev, state, (s) => usedFrames(s.refs)))}`}
        >
          {usedFrames(state.refs)} / {FRAMES}
        </dd>
        <dt className="text-muted">{t('st.eager')}</dt>
        <dd
          className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.stats.eagerCopies))}`}
        >
          {state.stats.eagerCopies}
        </dd>
      </dl>
      <DeltaLegend />
    </div>
  );
}
