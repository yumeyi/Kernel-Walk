import { useId } from 'react';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { INIT, loopProcessCount, type Proc, type ScenarioId, type State } from './engine';
import { layoutTree } from './layout';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Node({
  p,
  all,
  state,
  depth,
  t,
}: {
  p: Proc;
  all: Proc[];
  state: State;
  depth: number;
  t: T;
}) {
  const kids = all.filter((c) => c.ppid === p.pid && c.pid !== p.pid);
  return (
    <li>
      <span
        className={`inline-flex flex-wrap items-center gap-x-2 rounded border-l-4 px-2 py-0.5 text-xs tabular-nums ${
          p.state === 'zombie'
            ? 'bg-warn/15'
            : p.state === 'waiting'
              ? 'bg-accent/10'
              : 'bg-surface-2'
        } ${state.last === p.pid ? 'ring-2 ring-accent' : ''}`}
        style={{ borderLeftColor: procFill(p.pid) }}
      >
        <strong>PID {p.pid}</strong>
        <span className="text-muted">{t('tree.prog', { p: p.prog })}</span>
        <span className={p.state === 'zombie' ? 'font-semibold text-warn' : 'text-muted'}>
          {t(`tree.state.${p.state}` as StringKey)}
        </span>
        {p.state === 'zombie' && p.status !== null && (
          <span>{t('tree.status', { status: p.status })}</span>
        )}
      </span>
      {kids.length > 0 && (
        <ul className="m-0 list-none pl-5">
          {kids.map((k) => (
            <Node key={k.pid} p={k} all={all} state={state} depth={depth + 1} t={t} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function Stage({
  state,
  prev,
  scenario,
  n,
  t,
}: {
  state: State;
  prev?: State;
  scenario: ScenarioId;
  n: number;
  t: T;
}) {
  const arrowId = useId();
  const root = state.procs.find((p) => p.pid === INIT)!;
  const { nodes, height } = layoutTree(state.procs);
  const byPid = new Map(nodes.map((nd) => [nd.p.pid, nd]));

  return (
    <div className="flex flex-col gap-3 text-sm">
      <ScrollArea
        label={t('tree.title')}
        minWidth={minWidthFor(600, 9)}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox={`0 0 600 ${height}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t('tree.title')}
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
          {nodes.map((child) => {
            if (child.p.pid === INIT) return null;
            const parent = byPid.get(child.p.ppid);
            if (!parent) return null;
            const prevProc = prev?.procs.find((x) => x.pid === child.p.pid);
            const reparented = prevProc !== undefined && prevProc.ppid !== child.p.ppid;
            return (
              <line
                key={`e-${child.p.pid}`}
                x1={parent.x + parent.w / 2}
                y1={parent.y + 34}
                x2={child.x + child.w / 2}
                y2={child.y - 2}
                stroke={reparented ? 'rgb(var(--warn))' : 'rgb(var(--border))'}
                strokeWidth={reparented ? 2.2 : 1.5}
                strokeDasharray={reparented ? '4 2' : undefined}
                markerEnd={`url(#${arrowId})`}
              />
            );
          })}
          {nodes.map(({ p, x, y, w }) => {
            const active = state.last === p.pid;
            const zombie = p.state === 'zombie';
            return (
              <g key={p.pid}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={34}
                  rx={6}
                  fill={zombie ? 'rgb(var(--warn) / 0.16)' : 'rgb(var(--surface-2))'}
                  stroke={
                    active ? 'rgb(var(--accent))' : zombie ? 'rgb(var(--warn))' : procFill(p.pid)
                  }
                  strokeWidth={active ? 2.4 : 1.5}
                />
                <text
                  x={x + w / 2}
                  y={y + 14}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {p.pid} · {p.prog}
                </text>
                <text
                  x={x + w / 2}
                  y={y + 27}
                  textAnchor="middle"
                  fontSize={9}
                  fill={zombie ? 'rgb(var(--warn))' : 'rgb(var(--muted))'}
                >
                  {zombie ? `Z(${p.status ?? '?'})` : t(`tree.state.${p.state}` as StringKey)}
                </text>
              </g>
            );
          })}
        </svg>
      </ScrollArea>

      <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
        <section aria-label={t('tree.title')} className="rounded-lg bg-surface px-3 py-2">
          <h3 className="label m-0 mb-1">{t('tree.title')}</h3>
          <ul className="m-0 list-none p-0">
            <Node p={root} all={state.procs} state={state} depth={0} t={t} />
          </ul>
        </section>
        <div className="flex flex-col gap-2">
          <dl className="m-0 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border px-3 py-1.5">
              <dt className="text-[11px] text-muted">{t('stat.procs')}</dt>
              <dd
                className={`m-0 text-xl font-semibold tabular-nums ${delta(changed(prev, state, (s) => s.procs.length))}`}
              >
                {state.procs.length - 1}
              </dd>
            </div>
            <div className="rounded-lg border border-border px-3 py-1.5">
              <dt className="text-[11px] text-muted">{t('stat.forks')}</dt>
              <dd
                className={`m-0 text-xl font-semibold tabular-nums ${delta(changed(prev, state, (s) => s.forks))}`}
              >
                {state.forks}
              </dd>
            </div>
          </dl>
          {scenario === 'loop' && (
            <p className="m-0 text-xs text-muted">
              {t('stat.expected', { n: loopProcessCount(n) })}
            </p>
          )}
          <section
            aria-label={t('out.title')}
            className="rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs"
          >
            <h3 className="label m-0 mb-1 font-sans">{t('out.title')}</h3>
            {state.output.length === 0 ? (
              <p className="m-0 font-sans text-muted">{t('out.empty')}</p>
            ) : (
              state.output.map((l, i) => <div key={i}>{l}</div>)
            )}
          </section>
        </div>
      </div>
      <DeltaLegend />
    </div>
  );
}
