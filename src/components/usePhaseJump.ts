import { useCallback, useMemo } from 'react';
import type { PlayerControls } from './usePlayer';

interface PhaseStep {
  state: { phase: string | null };
}

export interface RailOptions {
  /**
   * Order the rail by the step that first reaches each phase instead of the declared order — for
   * walkthroughs that reach phases in another order (main calls pthread_join() before the worker runs).
   */
  byFirstVisit?: boolean;
}

/**
 * The phases a rail should show for this trace: only those the trace reaches (a scenario that skips a
 * phase must not show a button that does nothing).
 */
export function railPhases<P extends string>(
  phases: readonly P[],
  trace: readonly PhaseStep[],
  options: RailOptions = {},
): P[] {
  const first = (p: P) => trace.findIndex((s) => s.state.phase === p);
  const shown = phases.filter((p) => first(p) >= 0);
  return options.byFirstVisit ? shown.sort((a, b) => first(a) - first(b)) : shown;
}

/** `railPhases` mapped to `PhaseRail` items. */
export function railItems<P extends string>(
  phases: readonly P[],
  trace: readonly PhaseStep[],
  label: (p: P) => string,
  options: RailOptions = {},
): { id: P; label: string }[] {
  return railPhases(phases, trace, options).map((p) => ({ id: p, label: label(p) }));
}

/**
 * Phases finished at step `index`: reached before it and never reached again from it on. A phase the
 * trace returns to later (join → run → join, open → … → return → read → return) is not ticked early.
 */
export function completedPhases(trace: readonly PhaseStep[], index: number): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < index; i++) {
    const phase = trace[i]?.state.phase;
    if (phase) set.add(phase);
  }
  for (let i = index; i < trace.length; i++) {
    const phase = trace[i]!.state.phase;
    if (phase) set.delete(phase);
  }
  return set;
}

/**
 * Tracks finished phases and seeks to the next (or first) step whose `state.phase` matches a phase
 * selected in `PhaseRail`.
 *
 * The rail's `active` must be that same `state.phase`: a setup step the rail shows as no phase needs
 * `phase: null` in the engine, not a condition in the view, or a jump that wraps around lands on
 * that setup step with nothing lit (L-U26-01, guarded by `phaseRail.test.ts`).
 */
export function usePhaseJump<S extends { phase: string | null }>(
  trace: readonly { state: S }[],
  player: Pick<PlayerControls, 'index' | 'seek'>,
) {
  const { index, seek } = player;

  const completed = useMemo(() => completedPhases(trace, index), [trace, index]);

  const jumpToPhase = useCallback(
    (phaseId: string) => {
      const ahead = trace.findIndex((s, i) => i > index && s.state.phase === phaseId);
      const target = ahead >= 0 ? ahead : trace.findIndex((s) => s.state.phase === phaseId);
      if (target >= 0) seek(target);
    },
    [trace, index, seek],
  );

  return { completed, jumpToPhase };
}
