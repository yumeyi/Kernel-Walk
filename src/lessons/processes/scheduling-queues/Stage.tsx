import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { LIMITS, inMemory, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Chips({ pids, last, t }: { pids: number[]; last: number | null; t: T }) {
  if (pids.length === 0) return <span className="text-xs text-muted">{t('q.empty')}</span>;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
      {pids.map((p) => (
        <li
          key={p}
          className={`rounded border-2 px-2 py-0.5 font-mono text-xs font-semibold ${last === p ? 'ring-2 ring-accent' : ''}`}
          style={{ borderColor: procFill(p - 1) }}
        >
          P{p}
        </li>
      ))}
    </ul>
  );
}

export function Stage({ state, prev, t }: { state: State; prev?: State; t: T }) {
  const key = (pids: number[]) => pids.join(',');
  const box = (
    title: StringKey,
    pids: number[],
    pick: (s: State) => string,
    tone = 'border-border',
  ) => (
    <section
      aria-label={t(title)}
      className={`rounded-lg border-2 bg-surface px-3 py-2 ${tone} ${delta(changed(prev, state, pick))}`}
    >
      <h3 className="label m-0 mb-1">{t(title)}</h3>
      <Chips pids={pids} last={state.last} t={t} />
    </section>
  );
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        {box('q.jobs', state.jobs, (s) => key(s.jobs))}
        {box('q.swapped', state.swapped, (s) => key(s.swapped), 'border-dashed')}
      </div>
      <p className="m-0 text-xs font-semibold">
        <span className={delta(changed(prev, state, (s) => inMemory(s)))}>
          {t('mem.title', { n: inMemory(state), max: LIMITS.memory })}
        </span>
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {box('q.ready', state.ready, (s) => key(s.ready), 'border-accent')}
        {box(
          'q.cpu',
          state.running === null ? [] : [state.running],
          (s) => String(s.running ?? ''),
          'border-ok',
        )}
        <div className="flex flex-col gap-2">
          {box('q.disk', state.devices.disk, (s) => key(s.devices.disk), 'border-warn')}
          {box('q.net', state.devices.net, (s) => key(s.devices.net), 'border-warn')}
        </div>
      </div>
      {box('q.finished', state.finished, (s) => key(s.finished))}
      <DeltaLegend />
    </div>
  );
}
