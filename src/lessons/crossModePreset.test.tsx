import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
