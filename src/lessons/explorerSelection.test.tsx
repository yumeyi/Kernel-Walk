import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import E0 from './classic-problems/kernel-synchronization/Lesson';
import E1 from './cpu-scheduling/thread-scheduling/Lesson';
import E2 from './distributed-systems/network-vs-distributed-os/Lesson';
import E3 from './fs-implementation/fs-case-studies/Lesson';
import E4 from './fs-implementation/fs-structures/Lesson';
import E5 from './fs-interface/file-concept/Lesson';
import E6 from './io-systems/io-hardware/Lesson';
import E7 from './kernel-interface/syscall-parameters/Lesson';
import E8 from './mass-storage/storage-management/Lesson';
import E9 from './mass-storage/swap-space/Lesson';
import E10 from './memory-basics/address-binding/Lesson';
import E11 from './os-structure/os-case-studies/Lesson';
import E12 from './overview/computing-environments/Lesson';
import E13 from './overview/os-services/Lesson';
import E14 from './overview/what-is-an-os/Lesson';
import E15 from './protection/protection-principles/Lesson';
import E16 from './protection/sandboxing/Lesson';
import E17 from './security/cryptography-basics/Lesson';
import E18 from './security/malware/Lesson';
import E19 from './security/security-threats/Lesson';
import E20 from './threads/linux-clone/Lesson';
import E21 from './threads/thread-concept/Lesson';
import E22 from './virtual-memory/vm-case-studies/Lesson';
import E23 from './virtualization/containers/Lesson';
import E24 from './virtualization/emulation-jvm/Lesson';
import E25 from './virtualization/paravirtualization/Lesson';
import E26 from './virtualization/vm-concepts/Lesson';

const EXPLORERS: [string, ComponentType][] = [
  ['classic-problems/kernel-synchronization', E0],
  ['cpu-scheduling/thread-scheduling', E1],
  ['distributed-systems/network-vs-distributed-os', E2],
  ['fs-implementation/fs-case-studies', E3],
  ['fs-implementation/fs-structures', E4],
  ['fs-interface/file-concept', E5],
  ['io-systems/io-hardware', E6],
  ['kernel-interface/syscall-parameters', E7],
  ['mass-storage/storage-management', E8],
  ['mass-storage/swap-space', E9],
  ['memory-basics/address-binding', E10],
  ['os-structure/os-case-studies', E11],
  ['overview/computing-environments', E12],
  ['overview/os-services', E13],
  ['overview/what-is-an-os', E14],
  ['protection/protection-principles', E15],
  ['protection/sandboxing', E16],
  ['security/cryptography-basics', E17],
  ['security/malware', E18],
  ['security/security-threats', E19],
  ['threads/linux-clone', E20],
  ['threads/thread-concept', E21],
  ['virtual-memory/vm-case-studies', E22],
  ['virtualization/containers', E23],
  ['virtualization/emulation-jvm', E24],
  ['virtualization/paravirtualization', E25],
  ['virtualization/vm-concepts', E26],
];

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
  it.each(EXPLORERS)(
    '%s: a selection survives a remount; an unknown id selects nothing',
    (_, Lesson) => {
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
    },
  );

  it.each(EXPLORERS)('%s selects nothing for an unknown ?sel=', (name, Lesson) => {
    mount(Lesson, '?sel=no-such-box');
    // thread-scheduling opens on a default box: an unknown id falls back to it
    expect(document.querySelectorAll('svg [aria-pressed="true"]')).toHaveLength(
      name === 'cpu-scheduling/thread-scheduling' ? 1 : 0,
    );
  });
});
