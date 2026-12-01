import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { GanttChart } from '@/components/GanttChart';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { usePunctuation } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import type { Metrics, SchedState, SchedulerConfig } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

const STATE_STYLE: Record<string, string> = {
  new: 'text-muted',
  ready: 'text-accent',
  running: 'text-ok font-semibold',
  switching: 'text-warn',
  done: 'text-muted line-through decoration-1',
};

function Chip({
  index,
  label,
  dim,
  fresh,
}: {
  index: number;
  label: string;
  dim?: boolean;
  /** Just moved here in this step. */
  fresh?: boolean;
}) {
  return (
    <span
      className={`inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-md px-2 font-mono text-xs font-semibold ${dim ? 'opacity-50' : ''} ${delta(!!fresh)}`}
      style={{ background: procFill(index), color: procInk(index) }}
    >
      {label}
    </span>
  );
}

// the two charts scroll as one, so a time stays above the same time
function follow(from: RefObject<HTMLDivElement | null>, to: RefObject<HTMLDivElement | null>) {
  if (from.current && to.current && to.current.scrollLeft !== from.current.scrollLeft)
    to.current.scrollLeft = from.current.scrollLeft;
}

export function Stage({
  state,
  prev,
  compare,
  total,
  config,
  summary,
  onSeek,
  t,
}: {
  state: SchedState;
  /** The previous step's state, to outline what this step changed. */
  prev?: SchedState;
  /** Optional second schedule, drawn under the main Gantt chart and scrolled with it. */
  compare?: { label: string; header: ReactNode; chart: ReactNode };
  total: number;
  config: SchedulerConfig;
  summary: Metrics;
  onSeek: (time: number) => void;
  t: T;
}) {
  const mainBox = useRef<HTMLDivElement>(null);
  const vsBox = useRef<HTMLDivElement>(null);
  const hasCompare = compare !== undefined;
  useEffect(() => {
    const main = mainBox.current;
    const vs = vsBox.current;
    if (!main || !vs) return;
    const a = () => follow(mainBox, vsBox);
    const b = () => follow(vsBox, mainBox);
    main.addEventListener('scroll', a);
    vs.addEventListener('scroll', b);
    return () => {
      main.removeEventListener('scroll', a);
      vs.removeEventListener('scroll', b);
    };
  }, [hasCompare]);
  // on a phone the chart scrolls; keep the current time unit in view while stepping
  useScrollIntoView(mainBox, '[data-current]', [state.time]);
  const { withColon } = usePunctuation();
  const name = (i: number) => state.procs[i]?.id ?? '?';
  const levelNote = (lv: number) => {
    if (config.algorithm === 'mlfq')
      return lv < 2 ? t('stage.quantumOf', { q: config.mlfqQuanta[lv as 0 | 1] }) : t('stage.fcfs');
    if (config.algorithm === 'mlq')
      return lv === 0 ? t('stage.quantumOf', { q: config.quantum }) : t('stage.fcfs');
    if (config.algorithm === 'rr') return t('stage.quantumOf', { q: config.quantum });
    // these pick by burst or priority, so the order shown is only arrival order
    if (config.algorithm === 'sjf' || config.algorithm === 'srtf') return t('stage.byBurst');
    if (config.algorithm === 'priority' || config.algorithm === 'priority-p')
      return t('stage.byPriority');
    return '';
  };
  const showPriority = config.algorithm === 'priority' || config.algorithm === 'priority-p';
  const finished = state.done;
  const cpuChanged = changed(prev, state, (s) => `${s.cpu}:${s.cpuProc}`);
  const proc = (s: SchedState, i: number) => s.procs[i];
  const cell = (i: number, pick: (p: NonNullable<ReturnType<typeof proc>>) => unknown) =>
    delta(changed(prev, state, (s) => (proc(s, i) ? pick(proc(s, i)!) : undefined)));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-stretch gap-3">
        <div className="flex min-w-[7.5rem] flex-col items-center justify-center gap-1 rounded-lg border-2 border-border px-3 py-2">
          <span className="label">{t('stage.cpu')}</span>
          {state.cpu === 'run' && state.cpuProc !== null ? (
            <Chip index={state.cpuProc} label={name(state.cpuProc)} fresh={cpuChanged} />
          ) : state.cpu === 'cs' && state.cpuProc !== null ? (
            <span className={`text-xs text-warn ${delta(cpuChanged)}`}>
              {t('stage.cs')} → <span className="font-mono">{name(state.cpuProc)}</span>
            </span>
          ) : (
            <span className="text-xs text-muted">{finished ? '—' : t('stage.idle')}</span>
          )}
          <span className="font-mono text-xs text-muted">{t('stage.time', { t: state.time })}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {state.queues.map((q, lv) => (
            <div
              key={lv}
              className="flex min-h-[2.25rem] items-center gap-2 rounded-lg bg-surface-2 px-2 py-1"
            >
              <span className="w-20 shrink-0 text-xs text-muted">
                {state.queues.length > 1 ? t('stage.readyLevel', { n: lv }) : t('stage.ready')}
                {levelNote(lv) && (
                  // quantum notes are code-like; the pick-rule notes are prose (keep CJK out of mono)
                  <span
                    className={`block text-[10px] ${!/[^ -~]/.test(levelNote(lv)) ? 'font-mono' : ''}`}
                  >
                    {levelNote(lv)}
                  </span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {q.length === 0 ? (
                  <span className="text-xs text-muted">{t('stage.empty')}</span>
                ) : (
                  q.map((i, k) => (
                    <span key={i} className="flex items-center gap-1">
                      {k > 0 && (
                        <span className="text-muted" aria-hidden="true">
                          ‹
                        </span>
                      )}
                      <Chip
                        index={i}
                        label={showPriority ? `${name(i)}·${state.procs[i]!.priority}` : name(i)}
                        fresh={prev !== undefined && !prev.queues[lv]?.includes(i)}
                      />
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <p className="label m-0">{t('stage.gantt')}</p>
          <p className="m-0 text-xs tabular-nums text-muted" title={t('m.final')}>
            {withColon(t('m.wholeRun'))}
            {withColon(t('m.avgWaiting'))}
            <strong className="font-mono text-text">{fmt(summary.avgWaiting)}</strong> ·{' '}
            {withColon(t('m.avgTurnaround'))}
            <strong className="font-mono text-text">{fmt(summary.avgTurnaround)}</strong> ·{' '}
            {withColon(t('m.switches'))}
            <strong className="font-mono text-text">{summary.contextSwitches}</strong>
          </p>
        </div>
        <ScrollArea ref={mainBox} label={t('stage.gantt')} className="pb-1">
          <GanttChart
            segments={state.segments}
            total={total}
            current={finished ? undefined : state.time}
            onSeek={onSeek}
            labelOf={name}
            title={t('stage.gantt')}
            csLabel={t('stage.cs')}
            idleLabel={t('stage.idle')}
          />
        </ScrollArea>
      </div>

      {compare && (
        // No side padding and the same scroll position as the chart above, so equal times line up.
        <section aria-label={compare.label} className="border-t border-dashed border-border pt-2">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
            {compare.header}
          </div>
          <ScrollArea ref={vsBox} label={compare.label} className="pb-1">
            {compare.chart}
          </ScrollArea>
        </section>
      )}

      <div>
        <DeltaLegend />
        <ScrollArea label={t('table.label')} className="mt-1">
          <table className="w-full min-w-[34rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="py-1.5 pr-2 font-medium">PID</th>
                <th className="px-2 font-medium">{t('in.arrival')}</th>
                <th className="px-2 font-medium">{t('in.burst')}</th>
                {showPriority && <th className="px-2 font-medium">{t('in.priority')}</th>}
                {state.queues.length > 1 && <th className="px-2 font-medium">{t('in.queue')}</th>}
                <th className="px-2 font-medium">{t('table.remaining')}</th>
                <th className="px-2 font-medium">{t('table.state')}</th>
                <th className="px-2 font-medium">{t('table.completion')}</th>
                <th className="px-2 font-medium">{t('table.turnaround')}</th>
                <th className="px-2 font-medium">{t('table.waiting')}</th>
                <th className="px-2 font-medium">{t('table.response')}</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {state.procs.map((p) => {
                const done = p.completion !== null;
                const tat = done ? p.completion! - p.arrival : null;
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-border/60 ${state.cpuProc === p.index && state.cpu === 'run' ? 'bg-ok/10' : ''}`}
                  >
                    <td className="py-1.5 pr-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm align-middle"
                        style={{ background: procFill(p.index) }}
                      />{' '}
                      {p.id}
                    </td>
                    <td className="px-2">{p.arrival}</td>
                    <td className="px-2">{p.burst}</td>
                    {showPriority && <td className="px-2">{p.priority}</td>}
                    {state.queues.length > 1 && <td className="px-2">Q{p.level}</td>}
                    <td className="px-2">
                      <span className={cell(p.index, (x) => x.remaining)}>{p.remaining}</span>
                    </td>
                    <td className={`px-2 font-sans text-xs ${STATE_STYLE[p.state] ?? ''}`}>
                      <span className={cell(p.index, (x) => x.state)}>{t(`state.${p.state}`)}</span>
                    </td>
                    <td className="px-2">
                      <span className={cell(p.index, (x) => x.completion)}>
                        {done ? p.completion : '–'}
                      </span>
                    </td>
                    <td className="px-2">{tat ?? '–'}</td>
                    <td className="px-2">{tat !== null ? tat - p.burst : '–'}</td>
                    <td className="px-2">
                      <span className={cell(p.index, (x) => x.firstRun)}>
                        {p.firstRun !== null ? p.firstRun - p.arrival : '–'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollArea>
      </div>
    </div>
  );
}
