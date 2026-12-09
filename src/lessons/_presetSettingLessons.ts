/**
 * Test-only: action-log lessons whose presets also pick a setting through `usePresetSetting` (mode,
 * algorithm, scenario …), with the setting's URL key. Shared by the `settingUrl` and
 * `crossModePreset` guards; a new lesson that uses `usePresetSetting` with `useActionLog` belongs here.
 */
import type { ComponentType } from 'react';
import L0 from './synchronization/race-condition/Lesson';
import { PRESETS as P0 } from './synchronization/race-condition/presets';
import { strings as S0 } from './synchronization/race-condition/strings';
import L1 from './synchronization/software-mutual-exclusion/Lesson';
import { PRESETS as P1 } from './synchronization/software-mutual-exclusion/presets';
import { strings as S1 } from './synchronization/software-mutual-exclusion/strings';
import L2 from './synchronization/atomic-instructions/Lesson';
import { PRESETS as P2 } from './synchronization/atomic-instructions/presets';
import { strings as S2 } from './synchronization/atomic-instructions/strings';
import L3 from './synchronization/monitors/Lesson';
import { PRESETS as P3 } from './synchronization/monitors/presets';
import { strings as S3 } from './synchronization/monitors/strings';
import L4 from './synchronization/lock-free/Lesson';
import { PRESETS as P4 } from './synchronization/lock-free/presets';
import { strings as S4 } from './synchronization/lock-free/strings';
import L5 from './synchronization/semaphores/Lesson';
import { PRESETS as P5 } from './synchronization/semaphores/presets';
import { strings as S5 } from './synchronization/semaphores/strings';
import L6 from './synchronization/memory-barriers/Lesson';
import { PRESETS as P6 } from './synchronization/memory-barriers/presets';
import { strings as S6 } from './synchronization/memory-barriers/strings';
import L7 from './classic-problems/readers-writers/Lesson';
import { PRESETS as P7 } from './classic-problems/readers-writers/presets';
import { strings as S7 } from './classic-problems/readers-writers/strings';
import L8 from './classic-problems/dining-philosophers/Lesson';
import { PRESETS as P8 } from './classic-problems/dining-philosophers/presets';
import { strings as S8 } from './classic-problems/dining-philosophers/strings';
import L9 from './classic-problems/barrier/Lesson';
import { PRESETS as P9 } from './classic-problems/barrier/presets';
import { strings as S9 } from './classic-problems/barrier/strings';
import L10 from './classic-problems/bounded-buffer/Lesson';
import { PRESETS as P10 } from './classic-problems/bounded-buffer/presets';
import { strings as S10 } from './classic-problems/bounded-buffer/strings';
import L11 from './deadlocks/deadlock-conditions/Lesson';
import { PRESETS as P11 } from './deadlocks/deadlock-conditions/presets';
import { strings as S11 } from './deadlocks/deadlock-conditions/strings';

export type PresetSettingLesson = [
  name: string,
  Lesson: ComponentType,
  presets: readonly object[],
  strings: { en: object },
  key: string,
];

export const PRESET_SETTING_LESSONS: PresetSettingLesson[] = [
  ['race-condition', L0, P0, S0, 'mode'],
  ['software-mutual-exclusion', L1, P1, S1, 'algo'],
  ['atomic-instructions', L2, P2, S2, 'scenario'],
  ['monitors', L3, P3, S3, 'scenario'],
  ['lock-free', L4, P4, S4, 'mode'],
  ['semaphores', L5, P5, S5, 'impl'],
  ['memory-barriers', L6, P6, S6, 'model'],
  ['readers-writers', L7, P7, S7, 'scenario'],
  ['dining-philosophers', L8, P8, S8, 'scenario'],
  ['barrier', L9, P9, S9, 'scenario'],
  ['bounded-buffer', L10, P10, S10, 'scenario'],
  ['deadlock-conditions', L11, P11, S11, 'scenario'],
];

/** The values of `key` that the lesson's strings name (`<key>.<value>`), in order. */
export function settingValues(strings: { en: object }, key: string): string[] {
  return Object.keys(strings.en)
    .filter((k) => k.startsWith(`${key}.`) && k !== `${key}.label`)
    .map((k) => k.slice(key.length + 1));
}
