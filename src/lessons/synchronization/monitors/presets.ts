import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Whether the slot invariant is broken after the actions (checked by the engine test). */
  violation: boolean;
}

const seq = (...threads: number[]): Action[] => threads.map((thread) => ({ thread }));

/** C1 sleeps; P puts an item and signals; C2 slips in and takes it; then C1 resumes. */
const STEAL = seq(1, 1, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 1, 1);

export const PRESETS: Preset[] = [
  {
    id: 'mesa-if',
    label: {
      en: 'Mesa with `if`: a newcomer steals the item, the woken consumer takes nothing',
      'zh-TW': 'Mesa 搭配 `if`：新來的消費者搶走項目，被喚醒的消費者拿到空的',
    },
    scenario: 'mesa-if',
    actions: STEAL,
    violation: true,
  },
  {
    id: 'mesa-while',
    label: {
      en: 'Mesa with `while`: the same schedule, the woken consumer checks again and sleeps',
      'zh-TW': 'Mesa 搭配 `while`：同樣的排程，被喚醒的消費者再檢查一次，又回去睡',
    },
    scenario: 'mesa-while',
    actions: STEAL,
    violation: false,
  },
  {
    id: 'hoare',
    label: {
      en: 'Hoare signaling: the woken consumer gets the monitor immediately',
      'zh-TW': 'Hoare 的 signal：被喚醒的消費者立刻取得 monitor',
    },
    scenario: 'hoare-if',
    actions: seq(1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 2, 2),
    violation: false,
  },
];
