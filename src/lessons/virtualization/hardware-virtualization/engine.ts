import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type ScenarioId = 'exit' | 'ept' | 'walk';
export const SCENARIOS: ScenarioId[] = ['exit', 'ept', 'walk'];

export type Phase = 'enter' | 'run' | 'exit' | 'handle' | 'resume' | 'walk' | 'result';
export const PHASES: Phase[] = ['enter', 'run', 'exit', 'handle', 'resume', 'walk', 'result'];

/** Levels of both the guest page table and the EPT in the two-dimensional walk (x86-64, 4-level paging). */
export const LEVELS = 4;
/** Memory references of a TLB-missing access: (levels + 1) × (levels + 1) − 1, without the final data access. */
export const WALK_REFS = (LEVELS + 1) * (LEVELS + 1) - 1;

export interface State {
  /** null: the VMCS setup before the first VM entry, which is no phase on the rail. */
  phase: Phase | null;
  /** VMX root mode (hypervisor) or non-root mode (guest). */
  mode: 'root' | 'nonroot';
  /** Whether the processor state currently lives in the CPU (loaded) or in the VMCS (saved). */
  guestState: 'loaded' | 'saved';
  exitReason: 'cpuid' | 'ept-violation' | null;
  /** Guest instruction pointer as stored in the VMCS (an index into the demo code, ×1 for readability). */
  line: number | null;
  /** EPT entry for the guest-physical page: absent until the hypervisor installs it. */
  eptMapped: boolean | null;
  /** Memory references spent so far by the page walk, and which guest level it is on (5 = final translation). */
  refs: number | null;
  walkLevel: number | null;
  verdict: boolean;
}

export const GUEST_CODE = ['add eax, 1', 'cpuid', 'mov [gva], eax'] as const;

const base: State = {
  phase: null,
  mode: 'root',
  guestState: 'saved',
  exitReason: null,
  line: null,
  eptMapped: null,
  refs: null,
  walkLevel: null,
  verdict: false,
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
  const enter = { phase: 'enter', mode: 'nonroot', guestState: 'loaded' } as const;

  if (scenario === 'walk') {
    push(
      { phase: 'walk', mode: 'nonroot', guestState: 'loaded', refs: 0, walkLevel: 0 },
      'step.walkInit',
      ['walk-start'],
    );
    for (let level = 1; level <= LEVELS; level++) {
      push({ walkLevel: level, refs: level * (LEVELS + 1) }, 'step.walkLevel', ['walk-guest'], {
        level,
        ept: LEVELS,
        total: level * (LEVELS + 1),
      });
    }
    push({ walkLevel: LEVELS + 1, refs: WALK_REFS }, 'step.walkFinal', ['walk-final'], {
      ept: LEVELS,
      total: WALK_REFS,
    });
    push({ phase: 'result', verdict: true }, 'step.walkResult', ['tlb'], {
      total: WALK_REFS,
      native: LEVELS,
    });
    return steps;
  }

  push({}, 'step.init', ['setup']);
  push({ ...enter, line: 0 }, 'step.enter', ['enter']);
  push({ phase: 'run' }, 'step.direct', ['guest']);

  if (scenario === 'exit') {
    push(
      { phase: 'exit', mode: 'root', guestState: 'saved', exitReason: 'cpuid', line: 1 },
      'step.exitCpuid',
      ['cpuid', 'exit'],
    );
    push({ phase: 'handle', line: 2 }, 'step.handleCpuid', ['dispatch', 'handle']);
    push(
      { phase: 'resume', mode: 'nonroot', guestState: 'loaded', exitReason: null },
      'step.resume',
      ['resume'],
    );
    push({ phase: 'run' }, 'step.continue', ['access']);
    push({ phase: 'result', verdict: true, line: null }, 'step.resultExit', []);
    return steps;
  }

  // ept
  push({ line: 2, eptMapped: false }, 'step.touch', ['access']);
  push(
    { phase: 'exit', mode: 'root', guestState: 'saved', exitReason: 'ept-violation' },
    'step.eptViolation',
    ['exit'],
  );
  push({ phase: 'handle', eptMapped: true }, 'step.eptHandle', ['dispatch', 'ept-handle']);
  push(
    { phase: 'resume', mode: 'nonroot', guestState: 'loaded', exitReason: null },
    'step.resume',
    ['resume'],
  );
  push({ phase: 'run' }, 'step.retry', ['access']);
  push({ phase: 'result', verdict: true, line: null }, 'step.resultEpt', []);
  return steps;
}
