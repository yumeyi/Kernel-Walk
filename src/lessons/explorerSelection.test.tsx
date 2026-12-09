import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { LessonMeta } from './types';

// Every explorer lesson (meta.type === 'explorer'), found on disk so a new one is covered
// (Fix16 C1: the hand-written list had missed five).
const metas = import.meta.glob<{ default: LessonMeta }>(['./*/*/meta.ts', '!./_templates/**'], {
  eager: true,
});
const lessons = import.meta.glob<{ default: ComponentType }>(
  ['./*/*/Lesson.tsx', '!./_templates/**'],
  { eager: true },
);
const ALL_EXPLORERS: [string, ComponentType][] = Object.entries(metas)
  .filter(([, m]) => m.default.type === 'explorer')
  .map(([path]) => [
    path.slice(2, -'/meta.ts'.length),
    lessons[path.replace(/meta\.ts$/, 'Lesson.tsx')]!.default,
  ]);

// Explorers without selectable boxes: their choices are other URL parameters, tested by
// `urlSettings` / `hostileUrl`.
const NO_BOXES: Record<string, string> = {
  'deadlocks/deadlock-prevention': 'choices are ?view= ?cond= ?case= ?ordered=',
  'protection/access-matrix-implementation': 'choices are ?impl= ?q=',
};
// Explorers that do not keep their selection in the URL yet (M-U08-01). They run with
// it.fails below, so a lesson that is fixed makes the guard fail until its entry goes.
const NO_SEL_PENDING: Record<string, string> = {};
// Explorers that open on a default box: an unknown ?sel= falls back to it.
const DEFAULT_BOX = new Set([
  'cpu-scheduling/thread-scheduling',
  'cpu-scheduling/scheduling-basics',
  'cpu-scheduling/scheduler-case-studies',
  'synchronization/critical-section',
]);

const EXPLORERS = ALL_EXPLORERS.filter(([n]) => !(n in NO_SEL_PENDING) && !(n in NO_BOXES));
const NO_SEL = ALL_EXPLORERS.filter(([n]) => n in NO_SEL_PENDING);

function mount(Lesson: ComponentType, search: string) {
  const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
    initialEntries: [`/en/lessons/x${search}`],
  });
  const view = render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return { router, view };
}

// An explorer's selection is in the URL (?sel=), so a reload or a shared link keeps it.
describe('explorer selection in the URL', () => {
  const survives = (_: string, Lesson: ComponentType) => {
    const { router, view } = mount(Lesson, '');
    const box = () =>
      screen
        .getAllByRole('button')
        .find((b) => b.closest('svg') && b.getAttribute('aria-pressed') !== null);
    const first = box();
    expect(first).toBeDefined();
    const label = first!.getAttribute('aria-label');
    if (first!.getAttribute('aria-pressed') !== 'true') fireEvent.click(first!);
    expect(router.state.location.search).toMatch(/sel=/);
    const search = router.state.location.search;
    view.unmount();

    mount(Lesson, search);
    expect(screen.getAllByRole('button', { name: label! })[0]).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  };
  it.each(EXPLORERS)('%s: a selection survives a remount', survives);
  it.fails.each(NO_SEL)('%s: (pending) a selection survives a remount', survives);

  it.each(EXPLORERS)('%s selects nothing for an unknown ?sel=', (name, Lesson) => {
    mount(Lesson, '?sel=no-such-box');
    expect(document.querySelectorAll('svg [aria-pressed="true"]')).toHaveLength(
      DEFAULT_BOX.has(name) ? 1 : 0,
    );
  });

  it('finds every explorer, and the lists name only explorers', () => {
    expect(ALL_EXPLORERS.length).toBeGreaterThanOrEqual(32);
    const names = ALL_EXPLORERS.map(([n]) => n);
    for (const n of [...Object.keys(NO_SEL_PENDING), ...Object.keys(NO_BOXES), ...DEFAULT_BOX])
      expect(names).toContain(n);
  });
});

// Fix16 C2 (L-U00-03, L-U11-08, L-U22-04, L-U25-06): an id that is not a box of the view on screen
// (a stale link, or a box of another view) used to dim every box with none selected, and stayed in
// the URL. Lessons that draw their own diagram (not `RowDiagram`/`GroupExplorer`) fix it on their
// side; until then they are listed here.
const STALE_SEL_PENDING: Record<string, string> = {};

const pressed = () => document.querySelectorAll('[data-hotspot][aria-pressed="true"]');
// Dimmed boxes are right only next to a selected one (a lesson may open on a default box).
const dimmed = () =>
  pressed().length > 0 ? [] : [...document.querySelectorAll('[data-hotspot].opacity-50')];

const unknownSel = async (_: string, Lesson: ComponentType) => {
  const { router } = mount(Lesson, '?sel=no-such-box');
  expect(dimmed()).toHaveLength(0);
  await waitFor(() => expect(router.state.location.search).not.toContain('no-such-box'), {
    timeout: 300,
  });
};

// A box of another view: the view's own boxes are not dimmed and the id leaves the URL.
const CROSS_VIEW: [string, string][] = [
  ['overview/what-is-an-os', '?view=roles&sel=user'],
  ['security/security-threats', '?view=goals&sel=human'],
  ['security/malware', '?view=kinds&sel=backup'],
  ['fs-implementation/fs-structures', '?view=layers&sel=superblock'],
  ['classic-problems/kernel-synchronization', '?mech=futex&sel=sl-disable'],
];
const crossView = async (name: string, search: string) => {
  const Lesson = EXPLORERS.find(([n]) => n === name)![1];
  const { router } = mount(Lesson, search);
  expect(dimmed()).toHaveLength(0);
  expect(pressed()).toHaveLength(0);
  await waitFor(() => expect(router.state.location.search).not.toContain('sel='), {
    timeout: 300,
  });
  expect(router.state.location.search).toContain(search.slice(1).split('&')[0]!);
};

const pending = <T extends [string, ...unknown[]]>(rows: T[], yes: boolean) =>
  rows.filter(([n]) => n in STALE_SEL_PENDING === yes);

describe('a ?sel= that names no box on screen', () => {
  it.each(pending(EXPLORERS, false))('%s: no box is dimmed and the URL drops it', unknownSel);
  it.each(pending(CROSS_VIEW, false))('%s with %s', crossView);
  // Still failing: once a lesson is fixed this fails too, and its pending entry must go.
  it.fails.each(pending(EXPLORERS, true))('%s: (pending) unknown ?sel=', unknownSel);
  it.fails.each(pending(CROSS_VIEW, true))('%s: (pending) with %s', crossView);
});
