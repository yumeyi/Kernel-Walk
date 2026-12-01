import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Whether the system is deadlocked after the actions (checked by the engine test). */
  deadlock: boolean;
}

const seq = (...threads: number[]): Action[] => threads.map((thread) => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'deadlock',
    label: {
      en: 'Opposite order: each thread gets its first lock, then both wait forever',
      'zh-TW': '相反順序：各拿到第一把鎖，然後兩個都永遠等下去',
    },
    scenario: 'opposite',
    actions: seq(0, 1, 0, 1),
    deadlock: true,
  },
  {
    id: 'ordered',
    label: {
      en: 'One global lock order: T2 waits for a, no cycle can form',
      'zh-TW': '同一個全域鎖順序：T2 等待 a，不可能形成環',
    },
    scenario: 'ordered',
    actions: seq(0, 1, 0, 0, 0, 0, 1, 1, 1, 1),
    deadlock: false,
  },
  {
    id: 'trylock',
    label: {
      en: 'Trylock: both fail to get the second lock, back off and retry',
      'zh-TW': 'Trylock：兩者都拿不到第二把鎖，退避並重試',
    },
    scenario: 'trylock',
    actions: seq(0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1),
    deadlock: false,
  },
];
