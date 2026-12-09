import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Trace } from '@/engine/trace';
import { useActionLog } from './useActionLog';
import { usePresetSetting } from './usePresetSetting';

type A = number;
// One step per action plus the initial step; the state is the running sum.
const simulate = (actions: readonly A[]): Trace<number, 'k', 'm'> => {
  let sum = 0;
  return [0, ...actions].map((a) => {
    sum += a;
    return { state: sum, narration: { key: 'k', params: {} }, marks: [] };
  });
};
const PRESETS = [
  { id: 'a', actions: [1, 2, 3] },
  { id: 'b', actions: [10] },
];
const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;
const mount = (max = 5) => renderHook(() => useActionLog(PRESETS, max, simulate), { wrapper });

describe('useActionLog', () => {
  it('starts on the first preset at step 0', () => {
    const { result } = mount();
    expect(result.current.actions).toEqual([1, 2, 3]);
    expect(result.current.player.index).toBe(0);
    expect(result.current.activePreset).toBe('a');
    expect(result.current.discarded).toBe(0);
  });

  it('appending at the tail drops nothing', () => {
    const { result } = mount();
    act(() => result.current.player.last());
    act(() => result.current.dispatch(4));
    expect(result.current.actions).toEqual([1, 2, 3, 4]);
    expect(result.current.player.index).toBe(4);
    expect(result.current.discarded).toBe(0);
  });

  it('branching from an earlier step reports and can restore the dropped steps', () => {
    const { result } = mount();
    act(() => result.current.player.seek(1));
    act(() => result.current.dispatch(7));
    expect(result.current.actions).toEqual([1, 7]);
    expect(result.current.step.state).toBe(8);
    expect(result.current.discarded).toBe(2);
    expect(result.current.activePreset).toBe('');

    act(() => result.current.restore());
    expect(result.current.actions).toEqual([1, 2, 3]);
    expect(result.current.player.index).toBe(1);
    expect(result.current.activePreset).toBe('a');
    expect(result.current.discarded).toBe(0);
  });

  it('forgets the dropped steps after the next edit', () => {
    const { result } = mount();
    act(() => result.current.dispatch(5)); // at step 0: drops all three
    expect(result.current.discarded).toBe(3);
    act(() => result.current.dispatch(6));
    expect(result.current.discarded).toBe(0);
    act(() => result.current.restore());
    expect(result.current.actions).toEqual([5, 6]);
  });

  it('can branch from a full log but not append to it', () => {
    const { result } = mount(3);
    act(() => result.current.player.last());
    expect(result.current.canDispatch).toBe(false);
    act(() => result.current.dispatch(9));
    expect(result.current.actions).toEqual([1, 2, 3]);
    act(() => result.current.player.seek(2));
    expect(result.current.canDispatch).toBe(true);
    act(() => result.current.dispatch(9));
    expect(result.current.actions).toEqual([1, 2, 9]);
  });

  it('load, loadPreset, clear, undo and detach', () => {
    const { result } = mount();
    act(() => result.current.loadPreset('b'));
    expect(result.current.actions).toEqual([10]);
    expect(result.current.activePreset).toBe('b');
    act(() => result.current.detach());
    expect(result.current.activePreset).toBe('');
    act(() => result.current.load([4, 4], 'a'));
    expect(result.current.activePreset).toBe('a');
    act(() => result.current.player.last());
    act(() => result.current.undo());
    expect(result.current.actions).toEqual([4]);
    expect(result.current.discarded).toBe(0);
    act(() => result.current.clear());
    expect(result.current.actions).toEqual([]);
    expect(result.current.player.index).toBe(0);
  });

  it('undo after scrubbing back preserves the discarded future steps for restore', () => {
    const { result } = mount();
    act(() => result.current.player.seek(1));
    act(() => result.current.undo());
    expect(result.current.actions).toEqual([]);
    expect(result.current.discarded).toBe(3);

    act(() => result.current.restore());
    expect(result.current.actions).toEqual([1, 2, 3]);
    expect(result.current.player.index).toBe(1);
    expect(result.current.discarded).toBe(0);
  });
  describe('with fits (presets that also pick settings)', () => {
    const mountFits = (initial: string, mode: { current: string }) =>
      renderHook(
        () =>
          useActionLog(PRESETS, 5, simulate, {
            fits: (id) => (id === 'a' ? 'x' : 'y') === mode.current,
          }),
        {
          wrapper: ({ children }: { children: ReactNode }) => (
            <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
          ),
        },
      );

    it('does not show the default preset as active when the settings in the URL are not its own', () => {
      const mode = { current: 'y' };
      const { result } = mountFits('/', mode);
      expect(result.current.actions).toEqual([1, 2, 3]);
      expect(result.current.activePreset).toBe('');
    });

    it('a settings change keeps the preset as the action sequence and lights it again on return', () => {
      const mode = { current: 'x' };
      const { result, rerender } = mountFits('/?preset=b', mode);
      expect(result.current.activePreset).toBe('');
      mode.current = 'y';
      rerender();
      expect(result.current.activePreset).toBe('b');
      act(() => result.current.detach());
      mode.current = 'x';
      rerender();
      expect(result.current.actions).toEqual([10]);
      expect(result.current.activePreset).toBe('');
      mode.current = 'y';
      rerender();
      expect(result.current.activePreset).toBe('b');
    });

    it('editing the actions still drops the preset', () => {
      const mode = { current: 'x' };
      const { result } = mountFits('/', mode);
      act(() => result.current.player.last());
      act(() => result.current.dispatch(4));
      expect(result.current.activePreset).toBe('');
    });
  });
  it('a URL with a hand-picked setting but no preset starts with an empty log', () => {
    const at = (url: string) =>
      renderHook(() => useActionLog(PRESETS, 5, simulate, { manualKeys: ['mode'] }), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
        ),
      }).result.current;
    expect(at('/?mode=x').actions).toEqual([]);
    expect(at('/?mode=x').activePreset).toBe('');
    expect(at('/?mode=x&preset=b').actions).toEqual([10]);
    expect(at('/').actions).toEqual([1, 2, 3]);
  });
  // Fix16 C1: with a `usePresetSetting` for each manual key (as in the lessons).
  describe('with a preset setting', () => {
    const SET = [
      { id: 'a', mode: 'x' as const, actions: [1, 2, 3] },
      { id: 'b', mode: 'y' as const, actions: [10, 20] },
    ];
    function useLesson() {
      const [params] = useSearchParams();
      const named = SET.find((p) => p.id === params.get('preset')) ?? SET[0]!;
      const [mode, setMode] = usePresetSetting('mode', ['x', 'y'], named.mode);
      const log = useActionLog(SET, 5, simulate, {
        fits: (id) => SET.some((p) => p.id === id && p.mode === mode),
        manualKeys: ['mode'],
      });
      return { log, mode, setMode, search: useLocation().search };
    }
    // A data router, as on the site: it applies a navigation made while the page mounts.
    const at = (url: string) =>
      renderHook(useLesson, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <RouterProvider
            router={createMemoryRouter([{ path: '/', element: children }], {
              initialEntries: [url],
            })}
          />
        ),
      }).result;

    it('a hand-made run pins the setting; restoring the preset unpins it (M-U09-01)', () => {
      const r = at('/?preset=b');
      act(() => r.current.log.player.seek(1));
      act(() => r.current.log.undo());
      expect(r.current.search).toBe('?mode=y');
      act(() => r.current.log.restore());
      expect(r.current.search).toBe('?preset=b');
      act(() => r.current.log.player.last());
      act(() => r.current.log.dispatch(5));
      expect(r.current.search).toBe('?mode=y');
    });

    it('a preset that does not fit the setting in the URL opens empty (L-U10-07)', async () => {
      const r = at('/?preset=b&mode=x');
      await act(async () => {});
      expect(r.current.log.actions).toEqual([]);
      expect(r.current.log.activePreset).toBe('');
      expect(r.current.mode).toBe('x');
      expect(r.current.search).toBe('?mode=x');
    });

    it('an invalid setting opens on the first preset (L-U11-02)', async () => {
      const r = at('/?mode=bogus');
      await act(async () => {});
      expect(r.current.log.actions).toEqual([1, 2, 3]);
      expect(r.current.log.activePreset).toBe('a');
      expect(r.current.search).toBe('');
      expect(at('/?mode=y').current.log.actions).toEqual([]);
    });
  });

  it('records whether the dropped steps came from an undo or a branch', () => {
    const { result } = mount();
    act(() => result.current.player.seek(2));
    act(() => result.current.undo());
    expect(result.current.discardCause).toBe('undo');
    act(() => result.current.restore());
    act(() => result.current.player.seek(1));
    act(() => result.current.dispatch(9));
    expect(result.current.discardCause).toBe('branch');
  });
  it('a replayed run offers to jump to its end until the player gets there (S-synchronization-01)', () => {
    const { result } = mount();
    expect(result.current.replay).toBeNull();
    act(() => result.current.load([4, 5, 6, 7], null, { replay: true }));
    expect(result.current.player.index).toBe(0);
    expect(result.current.replay?.steps).toBe(4);
    act(() => result.current.replay!.toEnd());
    expect(result.current.player.index).toBe(4);
    expect(result.current.replay).toBeNull();
    act(() => result.current.player.seek(1));
    expect(result.current.replay?.steps).toBe(4);
    act(() => result.current.dispatch(1));
    expect(result.current.replay).toBeNull();
    act(() => result.current.load([4], null, { replay: true }));
    act(() => result.current.loadPreset('a'));
    expect(result.current.replay).toBeNull();
  });
});
