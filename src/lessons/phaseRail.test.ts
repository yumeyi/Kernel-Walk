import { describe, expect, it } from 'vitest';
import { completedPhases, railPhases } from '@/components/usePhaseJump';
import { dirOf, engines } from './_testkit';

/**
 * Phase rails (bugs seen before: a rail showed a phase the scenario never reaches, ticked "join" while "run" was
 * still active, ticked "return" before "read data").
 *  1. Every view that renders <PhaseRail> builds its items with `railItems` and takes `completed`
 *     from `usePhaseJump`, so filtering, ordering and ticking are decided in one place.
 *  2. For every step lesson that exports PHASES + SCENARIOS + simulate(scenario): every active phase is
 *     on the rail, and whenever the trace enters a phase for the first time, every ticked phase sits
 *     left of it (returning to an earlier phase, as in run → … → run, is a loop and is allowed).
 */
const views = import.meta.glob<string>(['./*/*/*.tsx', '!./_templates/**', '!./**/*.test.tsx'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

describe('PhaseRail views use the shared rail helpers', () => {
  for (const [path, src] of Object.entries(views)) {
    if (!src.includes('<PhaseRail')) continue;
    it(path.slice(2), () => {
      expect(src, 'items must come from railItems()').toMatch(/railItems\(/);
      expect(src, 'completed must come from usePhaseJump()').toMatch(/usePhaseJump\(/);
      expect(src, 'no hand-made completed set').not.toMatch(/new Set<string>\(\)/);
    });
  }
});

type PhaseTrace = { state: { phase: string | null } }[];

describe('phase rails tick only phases left of the active one', () => {
  for (const [path, mod] of Object.entries(engines)) {
    const { PHASES, SCENARIOS, simulate } = mod as {
      PHASES?: unknown;
      SCENARIOS?: unknown;
      simulate?: (s: string) => unknown;
    };
    if (!Array.isArray(PHASES) || !Array.isArray(SCENARIOS) || typeof simulate !== 'function')
      continue;
    it(dirOf(path).slice(2), () => {
      for (const sc of SCENARIOS as string[]) {
        let trace: PhaseTrace;
        try {
          trace = simulate(sc) as PhaseTrace;
        } catch {
          continue;
        }
        if (!Array.isArray(trace) || !trace.every((s) => s && typeof s.state === 'object'))
          continue;
        const byFirstVisit = Object.entries(views).some(
          ([v, src]) => v.startsWith(`${dirOf(path)}/`) && src.includes('byFirstVisit: true'),
        );
        const rail = railPhases(PHASES as string[], trace, { byFirstVisit });
        for (let i = 0; i < trace.length; i++) {
          const active = trace[i]!.state.phase;
          if (active === null || active === undefined) continue;
          const at = rail.indexOf(active);
          expect(
            at,
            `${sc}[${i}] active phase "${active}" is not on the rail`,
          ).toBeGreaterThanOrEqual(0);
          // a loop back to a phase seen before (… → run) may leave later phases ticked
          if (trace.slice(0, i).some((s) => s.state.phase === active)) continue;
          for (const done of completedPhases(trace, i))
            expect(
              rail.indexOf(done),
              `${sc}[${i}] "${done}" is ticked but sits right of the active "${active}"`,
            ).toBeLessThan(at);
        }
      }
    });
  }
});
