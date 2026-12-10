import type { ReactNode } from 'react';
import { PROC_IDS, type ProcId } from '@/system/components';
import { isProc, type ProcState, type QueueId, type SystemState } from '@/system/engine';
import type { StringKey } from '@/system/strings';
import { componentName } from './names';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const QUEUES: QueueId[] = ['nvme.sq', 'nvme.cq'];

/** PCBs of the processes and the run, wait and device queues (detailed view). */
export function ProcessPanel({
  state,
  prev,
  t,
}: {
  state: SystemState;
  prev: SystemState | undefined;
  t: T;
}) {
  const live = PROC_IDS.filter((id) => state.procs[id].status !== 'absent');
  const waiting = live.filter((id) => state.procs[id].status === 'waiting');
  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <h2 className="mb-2 text-xs font-medium text-muted">{t('pcb.title')}</h2>
        {live.length === 0 && <p className="m-0 text-muted">{t('queue.noTask')}</p>}
        <div className="flex flex-col gap-3">
          {live.map((id) => (
            <Pcb key={id} id={id} state={state} prevState={prev} prev={prev?.procs[id]} t={t} />
          ))}
        </div>
        <p className="m-0 mt-2 text-xs text-muted">{t('pcb.note')}</p>
      </section>

      <section>
        <h2 className="label mb-2">{t('queue.title')}</h2>
        <dl className="m-0 flex flex-col gap-2">
          {state.cpus.map((cpuState, c) => {
            const rawTask = state.tasks[c] ?? null;
            const task =
              cpuState.running === 'run.sched' &&
              isProc(rawTask) &&
              state.procs[rawTask].status !== 'running'
                ? 'sched'
                : rawTask;
            const ready = live.filter(
              (id) => state.procs[id].status === 'ready' && state.procs[id].cpu === c,
            );
            return (
              <div key={c} className="rounded-md bg-surface-2 px-3 py-2">
                <dt className="font-semibold">{t('queue.cpu', { n: c })}</dt>
                <dd className="m-0 text-muted">
                  {t('detail.field', { f: t('queue.current') })}
                  <span className="text-text">
                    {task === null
                      ? t('queue.noTask')
                      : task === 'idle'
                        ? t('queue.idleTask')
                        : task === 'kworker'
                          ? t('queue.kworker')
                          : task === 'sched'
                            ? t('queue.sched')
                            : componentName(state, task, t)}
                  </span>
                </dd>
                <dd className="m-0 text-muted">
                  {t('detail.field', { f: t('queue.ready') })}
                  <span className="text-text">
                    {ready.length
                      ? ready.map((id) => componentName(state, id, t)).join(t('list.sep'))
                      : t('queue.empty')}
                  </span>
                </dd>
              </div>
            );
          })}
          <div className="rounded-md bg-surface-2 px-3 py-2">
            <dt className="font-semibold">{t('queue.waiting')}</dt>
            {waiting.length === 0 ? (
              <dd className="m-0 text-muted">{t('queue.empty')}</dd>
            ) : (
              waiting.map((id) => (
                <dd key={id} className="m-0">
                  {componentName(state, id, t)}
                  <span className="text-muted"> → {t(state.procs[id].waitOn!)}</span>
                </dd>
              ))
            )}
          </div>
          {QUEUES.filter((q) => state.queues[q] !== undefined).map((q) => (
            <div key={q} className="rounded-md bg-surface-2 px-3 py-2">
              <dt className="font-semibold">{t(`queue.${q}`)}</dt>
              {state.queues[q]!.length === 0 ? (
                <dd className="m-0 text-muted">{t('queue.empty')}</dd>
              ) : (
                state.queues[q]!.map((e) => (
                  <dd key={e} className="m-0 font-mono text-xs">
                    {e}
                  </dd>
                ))
              )}
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

/** The CPU a PCB row shows: a task that has not been placed yet (or does not exist) has none. */
const cpuShown = (p: ProcState) => (p.status === 'new' || p.status === 'absent' ? '—' : p.cpu);

function Pcb({
  id,
  state,
  prevState,
  prev,
  t,
}: {
  id: ProcId;
  state: SystemState;
  prevState: SystemState | undefined;
  prev: ProcState | undefined;
  t: T;
}) {
  const p = state.procs[id];
  const changed = (k: keyof ProcState) =>
    prev !== undefined && JSON.stringify(prev[k]) !== JSON.stringify(p[k]);
  const regsFor = (s: SystemState, proc: ProcState) =>
    proc.status === 'running'
      ? t('pcb.regs.onCpu', { n: proc.cpu })
      : proc.status === 'terminated'
        ? '—'
        : proc.status === 'new' && !s.ptRegs[id]
          ? t('pcb.regs.none')
          : t('pcb.regs.saved');
  const regs = regsFor(state, p);
  const prevRegsWhere =
    prev !== undefined && prev.status !== 'absent' && regsFor(prevState!, prev) !== regs;
  const rows: [string, ReactNode, boolean, boolean?][] = [
    // a thread shows its TID and the process ID (TGID) it shares with its siblings
    ...(p.tgid !== undefined
      ? ([
          [t('pcb.tid'), p.pid, false, true],
          [t('pcb.pid'), p.tgid, false, true],
        ] as [string, ReactNode, boolean, boolean][])
      : ([[t('pcb.pid'), p.pid, false, true]] as [string, ReactNode, boolean, boolean][])),
    [t('pcb.ppid'), p.ppid, false, true],
    [
      t('pcb.state'),
      t(`status.${p.status as Exclude<typeof p.status, 'absent'>}`),
      changed('status'),
    ],
    // compare what the row shows: a new task's “—” turning into “0” is a change too
    [t('pcb.cpu'), cpuShown(p), prev !== undefined && cpuShown(prev) !== cpuShown(p), true],
    [t('pcb.regs'), regs, !!prevRegsWhere],
    [t('pcb.cr3'), p.cr3, changed('cr3'), true],
  ];
  if (p.waitOn) rows.push([t('pcb.wait'), t(p.waitOn), changed('waitOn')]);
  if (p.vruntimeMs !== undefined) {
    rows.push([t('pcb.vruntime'), `${p.vruntimeMs.toFixed(1)} ms`, changed('vruntimeMs'), true]);
  }
  return (
    <article className="rounded-lg border border-border p-3">
      <h3 className="m-0 mb-2 text-sm font-semibold">{componentName(state, id, t)}</h3>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        {rows.map(([k, v, hot, mono]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd
              className={`m-0 ${mono ? 'font-mono text-[13px]' : ''} ${hot ? 'font-semibold text-accent' : ''}`}
            >
              {v}
            </dd>
          </div>
        ))}
        <dt className="text-muted">{t('pcb.fds')}</dt>
        <dd className={`m-0 ${changed('fds') ? 'text-accent' : ''}`}>
          {p.fds.length === 0 ? (
            t('pcb.noFds')
          ) : (
            <ul className="m-0 list-none p-0 font-mono text-xs leading-5">
              {p.fds.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
        </dd>
      </dl>
    </article>
  );
}
