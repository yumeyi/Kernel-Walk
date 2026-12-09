import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import DistributedCoordination from './distributed-systems/distributed-coordination/Lesson';
import TimerProtection from './kernel-interface/timer-protection/Lesson';
import SystemEvolution from './overview/system-evolution/Lesson';
import ErrorDetection from './mass-storage/error-detection/Lesson';
import Raid from './mass-storage/raid/Lesson';
import ContiguousAllocation from './memory-basics/contiguous-allocation/Lesson';
import Authentication from './security/authentication/Lesson';
import ExploitMitigations from './security/exploit-mitigations/Lesson';
import DeadlockDetection from './deadlocks/deadlock-detection/Lesson';
import Livelock from './deadlocks/livelock/Lesson';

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
const tab = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });

// A discrete setting changed by hand is a URL parameter, so a reload or a shared link reopens it.
describe('settings changed by hand survive a reload', () => {
  it.each([
    ['raid', Raid, 'RAID level', 'RAID 1', 'level=raid1'],
    ['error-detection', ErrorDetection, 'Code', 'CRC', 'mode=crc'],
    ['authentication', Authentication, 'Password storage', 'Salted + slow hash', 'scheme=slow'],
    ['contiguous-allocation', ContiguousAllocation, 'Allocation unit (KB)', '16', 'unit=16'],
  ])('%s', (_, Lesson, group, name, param) => {
    const { router, view } = mount(Lesson, '');
    fireEvent.click(tab(group, name));
    expect(router.state.location.search).toContain(param);
    const search = router.state.location.search;
    view.unmount();
    mount(Lesson, search);
    expect(tab(group, name)).toHaveAttribute('aria-pressed', 'true');
  });

  it('exploit-mitigations keeps the defenses', () => {
    const { router, view } = mount(ExploitMitigations, '');
    const box = () => screen.getByRole('checkbox', { name: 'Stack canary', hidden: true });
    const was = (box() as HTMLInputElement).checked;
    fireEvent.click(box());
    expect(router.state.location.search).toContain('def=');
    const search = router.state.location.search;
    view.unmount();
    mount(ExploitMitigations, search);
    expect((box() as HTMLInputElement).checked).toBe(!was);
  });
  it.each([
    ['timer-protection', TimerProtection, 'Quantum (ticks)', '5', 'q=5', '?mode=timer'],
    [
      'system-evolution',
      SystemEvolution,
      'Time slice (time-sharing)',
      '5',
      'q=5',
      '?mode=timeshare',
    ],
    ['distributed-coordination', DistributedCoordination, 'Number of processes', '4', 'n=4', ''],
  ])('%s keeps a number typed in the box', (_, Lesson, label, value, param, start) => {
    const { router, view } = mount(Lesson, start);
    const box = () => screen.getByRole('textbox', { name: label, hidden: true });
    fireEvent.change(box(), { target: { value } });
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(router.state.location.search).toContain(param);
    const search = router.state.location.search;
    view.unmount();
    mount(Lesson, search);
    expect(box()).toHaveValue(value);
  });

  // Fix16 M-U12-01: these settings were plain useState; a reload or a shared link lost them.
  const tabSurvives = (Lesson: ComponentType, group: string, name: string) => {
    const { router, view } = mount(Lesson, '');
    fireEvent.click(tab(group, name));
    const search = router.state.location.search;
    view.unmount();
    mount(Lesson, search);
    expect(tab(group, name)).toHaveAttribute('aria-pressed', 'true');
  };
  it('deadlock-detection keeps the recovery', () =>
    tabSurvives(DeadlockDetection, 'Recovery', 'Abort all'));
  it('livelock keeps the back-off', () => tabSurvives(Livelock, 'Back-off', 'Random (0–3 ticks)'));
});
