import { useLayoutEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Trace } from '@/engine/trace';
import { useLessonParam } from './useLessonParam';
import { presetSettings } from './usePresetSetting';
import { usePlayer } from './usePlayer';

interface PresetLike<A> {
  id: string;
  actions: readonly A[];
}

/** The log as it was right before an action branched off an earlier step. */
interface Discarded<A> {
  actions: A[];
  index: number;
  count: number;
  preset: string;
  /** What dropped them: an action that branched off, or an undo in the middle of the log. */
  cause: 'branch' | 'undo';
}

/**
 * Shared state for action-log simulators (see `_templates/interactive/`): the log, the trace
 * reduced from it, the player, undo/clear, and `?preset=` URL sync. Appending jumps to the new
 * tail step; acting after scrubbing back drops the abandoned future, which `restore()` can bring
 * back until the next edit (see `ActionLogNotice`).
 *
 * `simulate` may close over lesson state such as a mode; wrap it in `useCallback` so the trace is
 * only recomputed when that state changes.
 *
 * Lessons whose presets also pick settings (a mode, a size …) pass `fits(presetId)`: whether the
 * current settings are that preset's. A preset is then shown as active only while it fits, and
 * `detach()` (a setting changed) keeps `?preset=` in the URL as the action sequence in use, so a
 * reload or a shared link shows the same run. Without `fits`, `detach()` drops the preset.
 *
 * Lessons whose settings come from `usePresetSetting` pass their URL keys as `manualKeys`
 * (Fix16 C1):
 * - a hand-made run (an action, an undo, a load without a preset) pins those settings in the URL,
 *   and restoring a preset's run that fits unpins them, so a reload shows the same settings;
 * - such a URL without `preset` opens with an empty log, but only if one of those keys holds a
 *   valid value (an invalid one is dropped, and the first preset loads);
 * - a hand-edited `?preset=` whose settings do not fit the ones in the URL is dropped: the page
 *   opens on the settings with an empty log (these lessons never write such a pair themselves).
 */
export function useActionLog<A, S, K extends string, M extends string>(
  presets: readonly PresetLike<A>[],
  max: number,
  simulate: (actions: readonly A[]) => Trace<S, K, M>,
  options: {
    fits?: (presetId: string) => boolean;
    /**
     * URL keys written only by a hand-made run (see `usePresetSetting`). A URL that has one of
     * them but no `preset` starts with an empty log instead of the first preset's actions.
     */
    manualKeys?: readonly string[];
  } = {},
) {
  const { fits, manualKeys = [] } = options;
  const [params] = useSearchParams();
  const ids = presets.map((p) => p.id);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', presets[0]!.id, ids);
  // Why the page opened with an empty log: a hand-made setting in the URL, or a preset that does
  // not fit the settings there. See the doc comment above.
  const [manualStart] = useState<'' | 'keys' | 'misfit'>(() =>
    manualKeys.length === 0
      ? ''
      : !params.has('preset')
        ? manualKeys.some((k) => params.has(k))
          ? 'keys'
          : ''
        : fits && !fits(urlPreset)
          ? 'misfit'
          : '',
  );
  const [activePreset, setActivePreset] = useState(manualStart ? '' : urlPreset);
  const [epoch, setEpoch] = useState(0);
  const [actions, setActions] = useState<A[]>(() =>
    manualStart ? [] : [...(presets.find((p) => p.id === urlPreset) ?? presets[0]!).actions],
  );
  const [discarded, setDiscarded] = useState<Discarded<A> | null>(null);
  // Length of a run loaded to be replayed (an example or a verifier's counterexample), until the
  // next edit or load.
  const [replaySteps, setReplaySteps] = useState<number | null>(null);
  const trace = useMemo(() => simulate(actions), [actions, simulate]);
  const player = usePlayer(trace.length, epoch);
  const step = trace[player.index]!;
  const full = actions.length >= max;
  // A full log can still branch from an earlier step (that drops the later ones).
  const canDispatch = !full || player.index < actions.length;

  useLayoutEffect(() => {
    if (manualStart === 'misfit') setUrlPreset(null);
    // Every manual key in the URL was invalid (and has been dropped): open on the first preset.
    const settings = presetSettings(manualKeys);
    if (manualStart === 'keys' && settings.length > 0 && !settings.some((s) => s.fromUrl)) {
      const first = presets[0]!;
      setActivePreset(first.id);
      setActions([...first.actions]);
    }
    // Mount only: this settles how the page opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pin = () => presetSettings(manualKeys).forEach((s) => s.pin());

  const manual = () => {
    setActivePreset('');
    setUrlPreset(null);
    pin();
  };

  const edit = (next: A[]) => {
    manual();
    setDiscarded(null);
    setReplaySteps(null);
    setActions(next);
    player.seek(next.length);
  };

  /**
   * Replace the whole log and restart playback (preset, mode switch, counterexample …). With
   * `replay` (an example or counterexample loaded at step 0), `ActionLogNotice` says how many
   * actions were loaded and offers to jump to the end, until the player gets there.
   */
  const load = (
    next: readonly A[],
    presetId: string | null = null,
    { replay = false }: { replay?: boolean } = {},
  ) => {
    setActivePreset(presetId ?? '');
    setUrlPreset(presetId);
    if (presetId === null) pin();
    setDiscarded(null);
    setReplaySteps(replay && next.length > 0 ? next.length : null);
    setActions([...next]);
    setEpoch((e) => e + 1);
  };

  return {
    actions,
    trace,
    player,
    step,
    full,
    canDispatch,
    /** The preset whose actions and settings are on screen, or '' (edited, or settings differ). */
    activePreset: activePreset && (!fits || fits(activePreset)) ? activePreset : '',
    /** Steps dropped by the last branching action or undo, while they can still be restored. */
    discarded: discarded?.count ?? 0,
    discardCause: discarded?.cause ?? 'branch',
    /** A replayed run that the player has not reached the end of yet, or null. */
    replay:
      replaySteps !== null && player.index < trace.length - 1
        ? { steps: replaySteps, toEnd: () => player.seek(trace.length - 1) }
        : null,
    dispatch: (a: A) => {
      if (!canDispatch) return;
      const kept = actions.slice(0, player.index);
      const dropped = actions.length - kept.length;
      edit([...kept, a]);
      if (dropped > 0) {
        setDiscarded({
          actions,
          index: player.index,
          count: dropped,
          preset: activePreset,
          cause: 'branch',
        });
      }
    },
    /** Undo the branching action and bring the dropped steps back. */
    restore: () => {
      if (!discarded) return;
      setReplaySteps(null);
      setActions(discarded.actions);
      setActivePreset(discarded.preset);
      setUrlPreset(discarded.preset || null);
      // Back on a preset's own run: its settings are implied again.
      if (discarded.preset && (!fits || fits(discarded.preset)))
        presetSettings(manualKeys).forEach((s) => s.unpin());
      setDiscarded(null);
      player.seek(discarded.index);
    },
    undo: () => {
      if (player.index === 0) return;
      const prevActions = actions;
      const prevIndex = player.index;
      const prevPreset = activePreset;
      const kept = actions.slice(0, player.index - 1);
      const dropped = actions.length - kept.length;
      edit(kept);
      if (prevIndex < prevActions.length) {
        setDiscarded({
          actions: prevActions,
          index: prevIndex,
          count: dropped,
          preset: prevPreset,
          cause: 'undo',
        });
      }
    },
    /** Another input such as a mode or size changed: the run no longer matches the preset. */
    detach: () => {
      if (!fits) manual();
      setDiscarded(null);
    },
    clear: () => load([]),
    load,
    loadPreset: (id: string) => {
      const p = presets.find((x) => x.id === id);
      if (p) load(p.actions, id);
    },
  };
}

export type ActionLog = Pick<
  ReturnType<typeof useActionLog>,
  'discarded' | 'discardCause' | 'restore' | 'canDispatch' | 'replay'
>;
