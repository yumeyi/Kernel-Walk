import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import CowLfs from './fs-implementation/cow-log-structured-fs/Lesson';
import ConsistencySemantics from './fs-interface/consistency-semantics/Lesson';
import FileLocking from './fs-interface/file-locking/Lesson';
import MessagePassing from './ipc/message-passing/Lesson';
import Rpc from './ipc/rpc/Lesson';
import RbacMac from './protection/rbac-mac/Lesson';
import SharedMemory from './ipc/shared-memory/Lesson';
import ImplicitThreading from './threads/implicit-threading/Lesson';
import Liveness from './synchronization/liveness/Lesson';
import Tlb from './paging/tlb/Lesson';
import KernelMemoryAllocation from './virtual-memory/kernel-memory-allocation/Lesson';
import Thrashing from './virtual-memory/thrashing/Lesson';
import VmConsiderations from './virtual-memory/vm-considerations/Lesson';
import {
  PRESET_SETTING_LESSONS,
  settingValues,
  type PresetSettingLesson,
} from './_presetSettingLessons';
import { renderLesson, stepCount, stepTo } from './_testRender';

function mount(Lesson: ComponentType, search: string) {
  const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
    initialEntries: [`/en/lessons/x${search}`],
  });
  render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}

describe('a preset that belongs to the other mode', () => {
  it.each([
    ['kernel-memory-allocation', KernelMemoryAllocation, '?mode=buddy&preset=reap'],
    ['vm-considerations', VmConsiderations, '?mode=pin&preset=col'],
    ['rbac-mac', RbacMac, '?mode=te&preset=blp-read-up'],
  ])('%s drops it from the URL', async (_, Lesson, search) => {
    const router = mount(Lesson, search);
    await waitFor(() => expect(router.state.location.search).not.toContain('preset='));
    expect(router.state.location.search).toContain('mode=');
  });

  it('keeps a preset of the current mode', async () => {
    const router = mount(KernelMemoryAllocation, '?mode=slab&preset=reap');
    await new Promise((r) => setTimeout(r, 20));
    expect(router.state.location.search).toBe('?mode=slab&preset=reap');
  });
});

describe('a link that names only a preset', () => {
  it.each([
    ['file-locking', FileLocking, '?preset=mandatory', 'mode=mandatory'],
    ['consistency-semantics', ConsistencySemantics, '?preset=lost-update', 'mode=session'],
    ['cow-log-structured-fs', CowLfs, '?preset=lfs-clean', 'mode=lfs'],
    ['rpc', Rpc, '?preset=cached', 'sem=atMostOnce'],
    ['shared-memory', SharedMemory, '?preset=count', 'mode=count'],
    ['message-passing', MessagePassing, '?preset=nonblocking', 'cap=2'],
    ['thrashing', Thrashing, '?preset=pff', 'mode=pff'],
  ])('%s fills in the settings the preset implies', async (_, Lesson, search, expected) => {
    const router = mount(Lesson, search);
    await waitFor(() => expect(router.state.location.search).toContain(expected));
    expect(router.state.location.search).toContain(search.slice(1));
  });

  // Fix16 M-U04-01: a setting put back to its default by hand (the preset stays in the URL as the
  // action sequence) must be written to the URL, or the fill brings the preset's value back on a
  // reload. Lessons do it with `useLessonParam`'s `{ explicit: true }`.
  const DEFAULT_BY_HAND_PENDING: Record<string, string> = {};
  const DEFAULT_BY_HAND: [string, ComponentType, string, string, string][] = [
    ['rpc', Rpc, '?preset=cached', 'Semantics', 'At-least-once (retry)'],
    ['message-passing', MessagePassing, '?preset=mailbox', 'Addressing', 'Direct (send to Q)'],
    ['shared-memory', SharedMemory, '?preset=count', 'Design', 'in / out only (B − 1 items)'],
    ['file-locking', FileLocking, '?preset=mandatory', 'Locking mode', 'Advisory (flock / fcntl)'],
    ['consistency-semantics', ConsistencySemantics, '?preset=lost-update', 'Semantics', 'UNIX'],
  ];
  const defaultByHand = async (
    _: string,
    Lesson: ComponentType,
    search: string,
    group: string,
    btn: string,
  ) => {
    const button = () =>
      within(screen.getByRole('group', { name: group })).getByRole('button', { name: btn });
    const router = mount(Lesson, search);
    await new Promise((r) => setTimeout(r, 20));
    fireEvent.click(button());
    await new Promise((r) => setTimeout(r, 20));
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    const url = router.state.location.search;
    cleanup();
    mount(Lesson, url);
    await new Promise((r) => setTimeout(r, 20));
    expect(button()).toHaveAttribute('aria-pressed', 'true');
  };
  it.each(DEFAULT_BY_HAND.filter(([n]) => !(n in DEFAULT_BY_HAND_PENDING)))(
    '%s: a default picked by hand survives a reload',
    defaultByHand,
  );
  // Still failing: once a lesson is fixed this fails too, and its pending entry must go.
  it.fails.each(DEFAULT_BY_HAND.filter(([n]) => n in DEFAULT_BY_HAND_PENDING))(
    '%s: (pending) a default picked by hand survives a reload',
    defaultByHand,
  );

  it('keeps settings the URL states explicitly', async () => {
    const router = mount(MessagePassing, '?preset=nonblocking&cap=unbounded');
    await new Promise((r) => setTimeout(r, 20));
    expect(router.state.location.search).toContain('cap=unbounded');
    expect(router.state.location.search).toContain('bs=no');
  });
});

describe('a preset is shown as active only while the settings are its own', () => {
  const pressed = (container: HTMLElement) =>
    Array.from(
      container.querySelectorAll('[role="group"][aria-label="Presets"] [aria-pressed="true"]'),
    ).map((b) => b.textContent);

  it.each([
    ['shared-memory', '?mode=count', SharedMemory],
    ['shared-memory', '?size=10', SharedMemory],
    ['message-passing', '?addr=indirect&cap=2', MessagePassing],
    ['rpc', '?sem=atMostOnce', Rpc],
  ])('%s with %s and no preset lights none', async (_, search, Lesson) => {
    mount(Lesson, search);
    await new Promise((r) => setTimeout(r, 20));
    expect(pressed(document.body)).toEqual([]);
  });

  it('a mode switch keeps the preset in the URL, so a reload shows the same run', async () => {
    const router = mount(SharedMemory, '?preset=wrap&mode=count');
    await new Promise((r) => setTimeout(r, 20));
    expect(router.state.location.search).toBe('?preset=wrap&mode=count');
    expect(pressed(document.body)).toEqual([]);
  });
});

describe('switching a tab keeps the URL on what is shown', () => {
  const click = (group: string, name: string) =>
    fireEvent.click(
      within(screen.getByRole('group', { name: group })).getByRole('button', { name }),
    );

  it.each([
    ['file-locking', '?mode=mandatory', FileLocking],
    ['consistency-semantics', '?mode=session', ConsistencySemantics],
  ])('%s with %s and no preset lights none', async (_, search, Lesson) => {
    mount(Lesson, search);
    await new Promise((r) => setTimeout(r, 20));
    expect(
      Array.from(
        document.querySelectorAll('[role="group"][aria-label="Presets"] [aria-pressed="true"]'),
      ),
    ).toEqual([]);
  });

  it('liveness: every scenario × remedy is a preset, so the URL follows the tabs', () => {
    const router = mount(Liveness, '');
    click('Scenario', 'Starvation');
    expect(router.state.location.search).toBe('?preset=starvation');
  });

  it('thrashing: each view returns to its own preset', () => {
    const router = mount(Thrashing, '?preset=ws-quiet');
    click('View', 'Fault-frequency control');
    expect(router.state.location.search).toContain('preset=pff');
    click('View', 'Working sets');
    expect(router.state.location.search).toContain('preset=ws-quiet');
    expect(router.state.location.search).toContain('mode=workingset');
  });

  it('tlb: the policy tab keeps the preset and goes into the URL', () => {
    const router = mount(Tlb, '?preset=scan');
    click('Replacement', 'FIFO');
    expect(router.state.location.search).toContain('preset=scan');
    expect(router.state.location.search).toContain('policy=fifo');
  });
  it('implicit-threading: a mode switch and back keeps the preset', () => {
    const router = mount(ImplicitThreading, '?preset=per-request');
    click('Technique', 'Thread pool');
    expect(router.state.location.search).toContain('preset=per-request');
    click('Technique', 'Thread per request');
    expect(router.state.location.search).toContain('preset=per-request');
  });
});

// Fix16 C1: cases each lesson fixes on its side. Pending ones run with it.fails, so a lesson that
// is fixed makes the guard fail until its entry leaves the list.
describe('lesson-side URL fixes (Fix16 C1)', () => {
  const pressedPresets = () =>
    Array.from(
      document.querySelectorAll('[role="group"][aria-label="Presets"] [aria-pressed="true"]'),
    ).map((b) => b.textContent);

  // L-U23-05: a preset of the other design in a hand-edited link is dropped, as in
  // kernel-memory-allocation.
  it.each([
    ['?mode=lfs&preset=cow-path', '?mode=lfs', 'Log-structured'],
    ['?mode=cow&preset=lfs-clean', '?mode=cow', 'Copy-on-write tree'],
  ])('cow-log-structured-fs drops a preset of the other mode: %s', async (search, kept, design) => {
    const router = mount(CowLfs, search);
    await waitFor(() => expect(router.state.location.search).toBe(kept), { timeout: 300 });
    expect(pressedPresets()).toEqual([]);
    expect(screen.getByRole('button', { name: design })).toHaveAttribute('aria-pressed', 'true');
  });

  // L-U20-01: the blank preset keeps the mode the user picked, so it fits every mode.
  it.each([
    ['file-locking', FileLocking, '?mode=mandatory&preset=empty'],
    ['consistency-semantics', ConsistencySemantics, '?mode=session&preset=empty'],
    ['consistency-semantics', ConsistencySemantics, '?mode=immutable&preset=empty'],
  ] as const)('%s: the blank preset lights in %s', async (_, Lesson, search) => {
    mount(Lesson, search);
    await new Promise((r) => setTimeout(r, 20));
    expect(pressedPresets()).toEqual(['Blank slate (manual)']);
  });

  // M-U05-05: a mode switch and back must not change the preset's data.
  it('implicit-threading: a mode switch and back keeps the data', () => {
    const { container } = renderLesson(ImplicitThreading, { search: '?preset=fork-join' });
    const stage = () => container.querySelector('.wb-stage')?.textContent;
    const before = stage();
    const g = () => screen.getByRole('group', { name: 'Technique' });
    fireEvent.click(within(g()).getByRole('button', { name: 'Thread pool' }));
    fireEvent.click(within(g()).getByRole('button', { name: 'Fork-join' }));
    expect(stage()).toBe(before);
  });
});

// Fix16 C1 (M-U09-01, L-U10-07, L-U11-02, L-U12-12): lessons whose settings come from
// `usePresetSetting` and whose log is `useActionLog` with `manualKeys`.
describe('preset settings and a hand-made run', () => {
  const presetLabels = (presets: readonly object[]) =>
    new Set(presets.map((p) => (p as { label: { en: string } }).label.en));
  const litPresets = (presets: readonly object[]) =>
    screen
      .queryAllByRole('button', { pressed: true, hidden: true })
      .filter((b) => presetLabels(presets).has(b.textContent ?? ''));
  const settingButton = (strings: { en: object }, key: string, value: string) => {
    const en = strings.en as Record<string, string>;
    return within(screen.getByRole('group', { name: en[`${key}.label`] })).getByRole('button', {
      name: en[`${key}.${value}`],
    });
  };
  // A preset whose setting differs from the first preset's, so a fallback would show.
  const pick = (presets: readonly object[], key: string) => {
    const all = presets as Record<string, unknown>[];
    return (all.find((p) => p[key] !== all[0]![key] && (p.actions as unknown[]).length > 1) ??
      all[1]!) as { id: string; actions: unknown[] } & Record<string, string>;
  };
  const undo = () => fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

  it.each(PRESET_SETTING_LESSONS)(
    '%s: preset → undo → reload keeps the setting and opens empty',
    (_, Lesson, presets, strings, key) => {
      const p = pick(presets, key);
      const { container, router } = renderLesson(Lesson, { search: `?preset=${p.id}` });
      stepTo(container, stepCount(container) - 1);
      undo();
      const url = router.state.location.search;
      expect(url).not.toContain('preset=');
      expect(url).toContain(`${key}=${p[key]}`);
      cleanup();

      const again = renderLesson(Lesson, { search: url });
      expect(settingButton(strings, key, p[key]!)).toHaveAttribute('aria-pressed', 'true');
      expect(stepCount(again.container)).toBe(1);
      expect(litPresets(presets)).toEqual([]);
    },
  );

  it.each(PRESET_SETTING_LESSONS)(
    '%s: undo in the middle, then restore, unpins the setting',
    (_, Lesson, presets, strings, key) => {
      const p = pick(presets, key);
      const { container, router } = renderLesson(Lesson, { search: `?preset=${p.id}` });
      const total = stepCount(container);
      stepTo(container, 2);
      undo();
      expect(router.state.location.search).toContain(`${key}=`);
      fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
      const url = router.state.location.search;
      expect(url).not.toContain(`${key}=`);
      expect(url).toBe(p.id === (presets[0] as { id: string }).id ? '' : `?preset=${p.id}`);
      cleanup();

      const again = renderLesson(Lesson, { search: url });
      expect(settingButton(strings, key, p[key]!)).toHaveAttribute('aria-pressed', 'true');
      expect(stepCount(again.container)).toBe(total);
    },
  );

  it.each(PRESET_SETTING_LESSONS)(
    '%s: a hand-edited preset of another setting opens empty and leaves the URL',
    async (_, Lesson, presets, strings, key) => {
      const p = pick(presets, key);
      const other = settingValues(strings, key).find(
        (v) => v !== p[key] && (presets as Record<string, unknown>[]).some((x) => x[key] === v),
      )!;
      const { container, router } = renderLesson(Lesson, {
        search: `?preset=${p.id}&${key}=${other}`,
      });
      expect(stepCount(container)).toBe(1);
      expect(settingButton(strings, key, other)).toHaveAttribute('aria-pressed', 'true');
      expect(litPresets(presets)).toEqual([]);
      await waitFor(() => expect(router.state.location.search).toBe(`?${key}=${other}`));
    },
  );

  // M-U11-01: a second click on the setting tab that is on reloaded the scenario and wiped the run.
  // Lessons pass `ignoreActive` to that ScenarioTabs.
  const keepsRun = (...[, Lesson, presets, strings, key]: PresetSettingLesson) => {
    const { container } = renderLesson(Lesson);
    const total = stepCount(container);
    stepTo(container, total - 1);
    fireEvent.click(settingButton(strings, key, (presets[0] as Record<string, string>)[key]!));
    expect(stepCount(container)).toBe(total);
  };
  it.each(PRESET_SETTING_LESSONS)(
    '%s: clicking the setting tab that is on keeps the run',
    keepsRun,
  );

  it.each(PRESET_SETTING_LESSONS)(
    '%s: an invalid setting in the URL opens on the first preset',
    async (_, Lesson, presets, __, key) => {
      const first = presets[0] as { actions: unknown[] };
      const { container, router } = renderLesson(Lesson, { search: `?${key}=bogus` });
      await waitFor(() => expect(router.state.location.search).toBe(''));
      expect(stepCount(container)).toBe(first.actions.length + 1);
    },
  );
});
