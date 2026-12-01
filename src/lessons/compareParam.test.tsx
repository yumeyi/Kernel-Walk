import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import CpuScheduler from './cpu-scheduling/cpu-scheduler/Lesson';
import DiskScheduling from './mass-storage/disk-scheduling/Lesson';
import ContiguousAllocation from './memory-basics/contiguous-allocation/Lesson';
import KernelArchitectures from './os-structure/kernel-architectures/Lesson';
import PageReplacement from './virtual-memory/page-replacement/Lesson';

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

// Comparing an option with itself is no comparison: ?vs= equal to the main choice is dropped from
// the URL, so it cannot come back after the next switch (L-os-structure-03, L-memory-basics-02).
describe('?vs= equal to the main choice is dropped', () => {
  it.each([
    ['cpu-scheduler', CpuScheduler, '?algo=sjf&vs=sjf'],
    ['disk-scheduling', DiskScheduling, '?algo=scan&vs=scan'],
    ['page-replacement', PageReplacement, '?algo=fifo&vs=fifo'],
    ['kernel-architectures', KernelArchitectures, '?arch=micro&vs=micro'],
    ['contiguous-allocation', ContiguousAllocation, '?policy=best&vs=best'],
    ['contiguous-allocation (default policy)', ContiguousAllocation, '?vs=first'],
  ])('%s', (_, Lesson, search) => {
    const router = mount(Lesson, search);
    expect(router.state.location.search).not.toContain('vs=');
  });
});
