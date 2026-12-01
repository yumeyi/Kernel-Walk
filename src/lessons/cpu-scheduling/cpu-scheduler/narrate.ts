import type { PreemptReason, SchedEvent, SchedState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const PREEMPT_KEY: Record<PreemptReason, StringKey> = {
  arrival: 'ev.preempt',
  aging: 'ev.preempt',
  switch: 'ev.preemptSwitch',
  'switch-aging': 'ev.preemptSwitchAging',
};

/** One event as a sentence. */
export function describeEvent(state: SchedState, e: SchedEvent, t: T): string {
  const name = (i: number) => state.procs[i]?.id ?? `#${i}`;
  const multi = state.queues.length > 1;
  switch (e.kind) {
    case 'arrive':
      return multi
        ? t('ev.arriveLevel', { p: name(e.proc), level: e.level })
        : t('ev.arrive', { p: name(e.proc) });
    case 'complete':
      return t('ev.complete', { p: name(e.proc) });
    case 'quantum':
      return e.fromLevel !== e.toLevel
        ? t('ev.demote', { p: name(e.proc), from: e.fromLevel, to: e.toLevel })
        : t('ev.quantum', { p: name(e.proc) });
    case 'quantum-continue':
      return t('ev.quantumContinue', { p: name(e.proc) });
    case 'preempt':
      return t(
        e.beforeRun
          ? e.reason === 'aging'
            ? 'ev.preemptFreshAging'
            : 'ev.preemptFresh'
          : PREEMPT_KEY[e.reason],
        {
          p: name(e.proc),
          by: name(e.by),
        },
      );
    case 'select':
      return t('ev.select', { p: name(e.proc) });
    case 'cs':
      return t('ev.cs', { from: name(e.from), to: name(e.to) });
    case 'cs-continue':
      return t('ev.csContinue', { to: name(e.to) });
    case 'aging':
      return t('ev.aging', { p: name(e.proc), priority: e.priority });
    case 'idle':
      return t('ev.idle');
    case 'finish':
      return t('ev.finish');
  }
}

/** Turn one step's events into sentences. */
export function narrate(state: SchedState, t: T): string[] {
  const lines = state.events.map((e) => describeEvent(state, e, t));
  if (state.cpu === 'run' && state.cpuProc !== null) {
    const p = state.procs[state.cpuProc]!;
    lines.push(t('ev.runs', { p: p.id, r: p.remaining }));
  }
  return lines;
}
