import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type PState =
  'new' | 'ready' | 'running' | 'waiting' | 'readySusp' | 'blockedSusp' | 'terminated';
export const STATES: PState[] = [
  'new',
  'ready',
  'running',
  'waiting',
  'readySusp',
  'blockedSusp',
  'terminated',
];
export type EventId =
  'admit' | 'dispatch' | 'interrupt' | 'ioWait' | 'ioDone' | 'exit' | 'swapOut' | 'swapIn';
export const EVENTS: EventId[] = [
  'admit',
  'dispatch',
  'interrupt',
  'ioWait',
  'ioDone',
  'exit',
  'swapOut',
  'swapIn',
];
export const PROCS = ['P1', 'P2', 'P3'] as const;

export type Action = { event: EventId; proc: number };

export interface State {
  states: PState[];
  /** Number of accepted / refused events so far. */
  accepted: number;
  refused: number;
  /** Process touched by the last action. */
  last: number | null;
}

export const LIMITS = { maxActions: 40 } as const;

/** Legal transitions: event → from-state → to-state. Everything else is refused. */
export const TRANSITIONS: Record<EventId, Partial<Record<PState, PState>>> = {
  admit: { new: 'ready' },
  dispatch: { ready: 'running' },
  interrupt: { running: 'ready' },
  ioWait: { running: 'waiting' },
  ioDone: { waiting: 'ready', blockedSusp: 'readySusp' },
  exit: { running: 'terminated' },
  swapOut: { ready: 'readySusp', waiting: 'blockedSusp' },
  swapIn: { readySusp: 'ready', blockedSusp: 'waiting' },
};

export const initialState = (): State => ({
  states: ['new', 'new', 'new'],
  accepted: 0,
  refused: 0,
  last: null,
});

/** Why an event is refused in a given state (a key suffix for the explanation string). */
export function refusalReason(
  event: EventId,
  from: PState,
  runningElsewhere: boolean,
): 'cpuBusy' | 'wrongState' {
  if (event === 'dispatch' && from === 'ready' && runningElsewhere) return 'cpuBusy';
  return 'wrongState';
}

export const legalEvents = (s: State, proc: number): EventId[] =>
  EVENTS.filter((e) => {
    const to = TRANSITIONS[e][s.states[proc]!];
    if (!to) return false;
    return !(e === 'dispatch' && s.states.some((x, i) => i !== proc && x === 'running'));
  });

type Result = { state: State; key: StringKey; params: Record<string, string | number> };

function apply(s: State, a: Action): Result {
  const proc = PROCS[a.proc] ? a.proc : 0;
  const name = PROCS[proc]!;
  const from = s.states[proc]!;
  const to = TRANSITIONS[a.event][from];
  const runningElsewhere = s.states.some((x, i) => i !== proc && x === 'running');
  const params = { proc: name, from, to: to ?? from, event: a.event };
  if (to && !(a.event === 'dispatch' && runningElsewhere)) {
    const states = s.states.map((x, i) => (i === proc ? to : x));
    return {
      state: { states, accepted: s.accepted + 1, refused: s.refused, last: proc },
      key: `ok.${a.event}` as StringKey,
      params,
    };
  }
  const why = refusalReason(a.event, from, runningElsewhere);
  return {
    state: { ...s, refused: s.refused + 1, last: proc },
    key: (why === 'cpuBusy'
      ? 'no.cpuBusy'
      : a.event === 'swapOut' && (from === 'readySusp' || from === 'blockedSusp')
        ? 'no.swapOutAgain'
        : `no.${a.event}`) as StringKey,
    params,
  };
}

export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      // a refused event returns at its guard: highlight that line, not the whole handler
      const refused = r.state.refused > state.refused;
      return {
        state: r.state,
        narration: { key: r.key, params: r.params },
        marks: [refused ? `${action.event}-no` : action.event],
      };
    },
  );
}
