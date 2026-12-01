import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { Localized } from '@/i18n/locales';
import HardwareMultithreading from './hardware-multithreading/Lesson';
import { PRESETS as HMT } from './hardware-multithreading/presets';
import { strings as hmtStrings } from './hardware-multithreading/strings';
import LinuxCfs from './linux-cfs/Lesson';
import { PRESETS as CFS } from './linux-cfs/presets';
import { strings as cfsStrings } from './linux-cfs/strings';
import Multiprocessor from './multiprocessor-scheduling/Lesson';
import { PRESETS as MP } from './multiprocessor-scheduling/presets';
import { strings as mpStrings } from './multiprocessor-scheduling/strings';
import ProportionalShare from './proportional-share/Lesson';
import { PRESETS as PS } from './proportional-share/presets';
import { strings as psStrings } from './proportional-share/strings';
import RealTime from './real-time-scheduling/Lesson';
import { PRESETS as RT } from './real-time-scheduling/presets';
import { strings as rtStrings } from './real-time-scheduling/strings';
import Evaluation from './scheduling-evaluation/Lesson';
import { PRESETS as EV } from './scheduling-evaluation/presets';
import { strings as evStrings } from './scheduling-evaluation/strings';

interface P {
  id: string;
  label: Localized;
  mode: string;
}
const withMode = (ps: readonly { id: string; label: Localized; input: { mode: string } }[]) =>
  ps.map((p) => ({ id: p.id, label: p.label, mode: p.input.mode }));

const LESSONS: [string, ComponentType, P[], { en: Record<string, string> }][] = [
  ['linux-cfs', LinuxCfs, withMode(CFS), cfsStrings],
  ['proportional-share', ProportionalShare, withMode(PS), psStrings],
  ['real-time-scheduling', RealTime, withMode(RT), rtStrings],
  ['hardware-multithreading', HardwareMultithreading, withMode(HMT), hmtStrings],
  ['multiprocessor-scheduling', Multiprocessor, withMode(MP), mpStrings],
  [
    'scheduling-evaluation',
    Evaluation,
    EV.map((p) => ({ id: p.id, label: p.label, mode: p.mode })),
    evStrings,
  ],
];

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

describe('a mode switch keeps the preset data and its URL (M-cpu-scheduling-04)', () => {
  it.each(LESSONS)('%s', (_, Lesson, presets, strings) => {
    const p = presets[1]!;
    const other = Object.keys(strings.en)
      .filter((k) => /^mode\.[^.]+$/.test(k) && k !== 'mode.label' && k !== `mode.${p.mode}`)
      .map((k) => k.slice(5))[0]!;
    const router = mount(Lesson, `?preset=${p.id}`);
    const presetButton = () => screen.getAllByRole('button', { name: p.label.en })[0]!;
    expect(presetButton()).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: strings.en[`mode.${other}`]! }));
    expect(router.state.location.search).toContain(`preset=${p.id}`);
    expect(router.state.location.search).toContain(`mode=${other}`);
    expect(presetButton()).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: strings.en[`mode.${p.mode}`]! }));
    expect(presetButton()).toHaveAttribute('aria-pressed', 'true');
  });

  it.each(LESSONS)(
    '%s reloads with the preset data under the other mode, none lit',
    (_, Lesson, presets, strings) => {
      const p = presets[1]!;
      const other = Object.keys(strings.en)
        .filter((k) => /^mode\.[^.]+$/.test(k) && k !== 'mode.label' && k !== `mode.${p.mode}`)
        .map((k) => k.slice(5))[0]!;
      mount(Lesson, `?preset=${p.id}&mode=${other}`);
      expect(screen.getAllByRole('button', { name: p.label.en })[0]).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(screen.getByRole('button', { name: strings.en[`mode.${other}`]! })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    },
  );
});
