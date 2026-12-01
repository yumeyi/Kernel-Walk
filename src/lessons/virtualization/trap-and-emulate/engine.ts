import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type ScenarioId = 'trap' | 'sensitive' | 'translate';
export const SCENARIOS: ScenarioId[] = ['trap', 'sensitive', 'translate'];

export type Phase = 'run' | 'trap' | 'emulate' | 'resume' | 'translate' | 'result';
export const PHASES: Phase[] = ['run', 'trap', 'emulate', 'resume', 'translate', 'result'];

/** The guest kernel code shown on the stage. `kind` explains why each instruction matters. */
// The critical section disables interrupts before it reads counter (Fix14 L-trap-and-emulate-01).
export const GUEST_CODE: { text: string; kind: 'normal' | 'privileged' | 'sensitive' }[] = [
  { text: 'cli', kind: 'privileged' },
  { text: 'mov eax, [counter]', kind: 'normal' },
  { text: 'add eax, 1', kind: 'normal' },
  { text: 'mov [counter], eax', kind: 'normal' },
  { text: 'pushf', kind: 'sensitive' },
];

export interface State {
  /** null on the binary-translation opening step: no guest instruction has run yet. */
  phase: Phase | null;
  runner: 'guest' | 'vmm' | 'translator';
  /** Real CPU mode: the guest kernel itself always runs deprivileged, in user mode. */
  cpu: 'user' | 'kernel';
  /** Interrupt flag as the guest believes it to be (kept in the hypervisor’s per-vCPU structure). */
  vif: 0 | 1;
  /** The flag in the real CPU. The hypervisor must keep interrupts enabled for itself. */
  rif: 0 | 1;
  /** Index into GUEST_CODE of the current instruction, or null. */
  line: number | null;
  /** Number of translated blocks in the translation cache. */
  cache: number;
  /** The interrupt-flag value the guest read with pushf, if it did. */
  seen: 0 | 1 | null;
  verdict: 'ok' | 'broken' | null;
}

const base: State = {
  phase: 'run',
  runner: 'guest',
  cpu: 'user',
  vif: 1,
  rif: 1,
  line: null,
  cache: 0,
  seen: null,
  verdict: null,
};

/** Pure and deterministic. */
export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [];
  let s: State = base;
  const push = (
    patch: Partial<State>,
    key: StringKey,
    marks: string[],
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };

  if (scenario === 'translate') {
    push({ phase: null }, 'step.initBt', ['init']);
    push({ phase: 'translate', runner: 'translator', cpu: 'kernel', line: 0 }, 'step.scan', [
      'translate',
    ]);
    push({ cache: 1 }, 'step.rewrite', ['rewrite']);
    // the translated block runs: highlight the rewritten instructions, not the original ones
    push({ phase: 'run', runner: 'guest', cpu: 'user', line: 0, vif: 0 }, 'step.runTranslated', [
      'bt-cli',
    ]);
    push({ line: 4, seen: 0 }, 'step.pushfTranslated', ['bt-pushf']);
    // the whole translated block is reused: no single guest line is current
    push({ line: null }, 'step.cacheHit', ['cache']);
    push({ phase: 'result', verdict: 'ok', line: null }, 'step.resultBt', ['result']);
    return steps;
  }

  // nothing has run yet, so no phase is lit (as in the translate scenario)
  push({ phase: null }, 'step.init', ['init']);
  // the guest's first instruction, cli, is what traps
  push({ phase: 'trap', runner: 'vmm', cpu: 'kernel', line: 0 }, 'step.trap', ['cli', 'trap']);
  push({ phase: 'emulate', vif: 0 }, 'step.emulate', ['emulate']);
  push(
    // the guest continues right after cli, at mov eax, [counter]
    { phase: 'resume', runner: 'guest', cpu: 'user', line: 1 },
    'step.resume',
    ['resume'],
  );
  if (scenario === 'trap') {
    push({ phase: 'run', line: 1 }, 'step.direct', ['load']);
    push({ line: 2 }, 'step.direct', ['add']);
    push({ phase: 'result', verdict: 'ok', line: null }, 'step.resultTrap', ['result']);
  } else {
    push({ phase: 'run', line: 4, seen: s.rif }, 'step.pushfLeak', ['pushf']);
    push({ phase: 'result', verdict: 'broken', line: null }, 'step.resultBroken', ['result']);
  }
  return steps;
}
