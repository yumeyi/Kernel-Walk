import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { useId } from 'react';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { diskBlock, PAGES, type DemandState, type Phase } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const PCB_STYLE = {
  running: 'bg-ok/15 border-ok',
  blocked: 'bg-warn/15 border-warn',
  ready: 'bg-accent/15 border-accent',
  terminated: 'bg-surface-2 border-border text-muted',
} as const;

const FLOW_NODES: readonly { id: Phase; x: number; alts?: readonly Phase[] }[] = [
  { id: 'access', x: 10 },
  { id: 'check', x: 112, alts: ['trap'] },
  { id: 'frame', x: 214, alts: ['writeback'] },
  { id: 'read', x: 316 },
  { id: 'update', x: 418 },
  { id: 'restart', x: 520 },
];

export function Stage({ state, prev, t }: { state: DemandState; prev?: DemandState; t: T }) {
  const { withColon } = useI18n();
  const arrowId = useId();
  const refPage = state.ref?.page ?? -1;
  const terminated = state.phase === 'terminate';

  return (
    <div className="flex flex-col gap-3">
      {/* smallest label 10.5 units: ≥ 10 px on a phone, scrolling below this width (§8) */}
      <ScrollArea
        label={t('flow.label')}
        minWidth={minWidthFor(622, 10.5)}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox="0 0 622 96"
          className="block h-auto w-full"
          role="img"
          aria-label={t('flow.label')}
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
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--accent))" />
            </marker>
          </defs>
          {FLOW_NODES.map((n, i) => {
            const on = n.id === state.phase || (n.alts?.includes(state.phase) ?? false);
            const segv = terminated && i === 1;
            const stroke = segv
              ? 'rgb(var(--err))'
              : on
                ? 'rgb(var(--accent))'
                : 'rgb(var(--border))';
            return (
              <g key={n.id}>
                {i > 0 && (
                  <line
                    x1={FLOW_NODES[i - 1]!.x + 86}
                    y1={36}
                    x2={n.x - 2}
                    y2={36}
                    stroke={on ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
                    strokeWidth={on ? 2 : 1.2}
                    markerEnd={`url(#${arrowId})`}
                  />
                )}
                <rect
                  x={n.x}
                  y={16}
                  width={86}
                  height={40}
                  rx={7}
                  fill={on ? 'rgb(var(--accent) / 0.14)' : 'rgb(var(--surface-2))'}
                  stroke={stroke}
                  strokeWidth={on || segv ? 2.4 : 1.2}
                />
                <text
                  x={n.x + 43}
                  y={35}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={on ? 700 : 500}
                  fill="rgb(var(--text))"
                >
                  {t(`flow.${n.id}` as StringKey)}
                </text>
                {/* the handler's steps 1–5 as in the lesson text; the CPU access triggers them */}
                {i > 0 && (
                  <text
                    x={n.x + 43}
                    y={49}
                    textAnchor="middle"
                    fontSize={10.5}
                    fill="rgb(var(--muted))"
                  >
                    {i}
                  </text>
                )}
              </g>
            );
          })}
          {terminated && (
            <g>
              <line x1={155} y1={56} x2={155} y2={70} stroke="rgb(var(--err))" strokeWidth={2} />
              <rect
                x={95}
                y={70}
                width={120}
                height={22}
                rx={5}
                fill="rgb(var(--err) / 0.15)"
                stroke="rgb(var(--err))"
                strokeWidth={1.8}
              />
              <text
                x={155}
                y={85}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="rgb(var(--err))"
              >
                SIGSEGV
              </text>
            </g>
          )}
        </svg>
      </ScrollArea>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="label mb-1">{t('pt.title')}</p>
          <table className="w-full border-collapse text-xs" aria-label={t('pt.title')}>
            <thead>
              <tr className="text-left text-muted">
                <th className="py-0.5 pr-2 font-medium">{t('pt.page')}</th>
                <th className="py-0.5 pr-2 font-medium">{t('pt.valid')}</th>
                <th className="py-0.5 font-medium">{t('pt.where')}</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: PAGES }, (_, p) => {
                const e = state.pages[p]!;
                const on = refPage === p;
                const bad = on && state.pcb === 'terminated';
                const rowChanged = changed(
                  prev,
                  state,
                  (s) => `${s.pages[p]!.valid}-${s.pages[p]!.frame}`,
                );
                return (
                  <tr
                    key={p}
                    aria-current={on ? 'true' : undefined}
                    className={`border-t border-border/60 ${
                      bad ? 'bg-err/15' : on ? 'bg-accent/15 font-semibold' : ''
                    }`}
                  >
                    <td className="py-0.5 pr-2 font-mono">{p}</td>
                    <td className={`py-0.5 pr-2 font-mono ${delta(rowChanged)}`}>
                      {e.valid ? 'v' : 'i'}
                    </td>
                    <td className={`py-0.5 ${delta(rowChanged)}`}>
                      {e.valid ? (
                        <span className="font-mono">{e.frame}</span>
                      ) : e.legal ? (
                        <span className="text-muted">
                          {t('pt.disk')} <span className="font-mono">{diskBlock(p)}</span>
                        </span>
                      ) : (
                        <span className="text-muted">{t('pt.illegal')}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <p className="label mb-1">{t('mem.title')}</p>
          <ol className="m-0 flex list-none flex-col gap-1 p-0 text-xs">
            {state.frames.map((fr, f) => {
              const isTarget = state.target === f;
              const isVictim = state.victim === f && fr !== null;
              const frameChanged = changed(
                prev,
                state,
                (s) => `${s.frames[f]?.page ?? 'x'}-${s.frames[f]?.dirty ?? false}`,
              );
              return (
                <li
                  key={f}
                  className={`flex items-center gap-2 rounded border px-2 py-1 ${
                    isVictim
                      ? 'border-warn bg-warn/15'
                      : isTarget
                        ? 'border-accent bg-accent/15 font-semibold'
                        : 'border-border'
                  } ${delta(frameChanged)}`}
                >
                  <span className="w-14 shrink-0 text-muted">{t('mem.frame', { n: f })}</span>
                  {fr ? (
                    <>
                      <span>{t('mem.page', { n: fr.page })}</span>
                      {isVictim && (
                        <span className="rounded bg-warn/25 px-1">{t('mem.victim')}</span>
                      )}
                      {fr.dirty && (
                        <span className="ml-auto rounded bg-warn/25 px-1">{t('mem.dirty')}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-muted">{t('mem.free')}</span>
                  )}
                  {isTarget && !isVictim && (
                    <span className="ml-auto rounded bg-accent/25 px-1">{t('mem.target')}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div>
        <p className="label mb-1">{t('st.title')}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded border border-border px-2 py-0.5 ${delta(changed(prev, state, (s) => s.kernel))}`}
          >
            {withColon(t('st.mode'))}
            <strong>{t(state.kernel ? 'st.kernel' : 'st.user')}</strong>
          </span>
          <span
            className={`rounded border px-2 py-0.5 ${PCB_STYLE[state.pcb]} ${delta(changed(prev, state, (s) => s.pcb))}`}
          >
            {withColon(t('st.pcb'))}
            <strong>{t(`st.${state.pcb}` as StringKey)}</strong>
          </span>
        </div>
        <dl className="m-0 mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
          <dt className="text-muted">{t('st.faults')}</dt>
          <dd className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.faults))}`}>
            {state.faults}
          </dd>
          <dt className="text-muted">{t('st.reads')}</dt>
          <dd className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.diskReads))}`}>
            {state.diskReads}
          </dd>
          <dt className="text-muted">{t('st.writes')}</dt>
          <dd className={`m-0 font-semibold ${delta(changed(prev, state, (s) => s.diskWrites))}`}>
            {state.diskWrites}
          </dd>
        </dl>
      </div>
      <DeltaLegend />
    </div>
  );
}
