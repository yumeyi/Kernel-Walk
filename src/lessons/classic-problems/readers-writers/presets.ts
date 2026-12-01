import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Readers that overtook the waiting writer at the end (checked by the engine test). */
  overtakes?: number;
  violation?: boolean;
}

const rep = (thread: number, n: number): Action[] => Array.from({ length: n }, () => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'first-starve',
    label: {
      en: 'Readers-preference: R2 and R3 walk past the waiting writer',
      'zh-TW': '讀者優先：R2、R3 越過正在等待的寫者',
    },
    scenario: 'first',
    actions: [
      ...rep(0, 4),
      ...rep(3, 1),
      ...rep(1, 4),
      ...rep(2, 4),
      ...rep(0, 5),
      ...rep(1, 5),
      ...rep(2, 5),
      ...rep(3, 2),
    ],
    overtakes: 2,
  },
  {
    id: 'second-wait',
    label: {
      en: 'Writers-preference: R2 must wait behind the writer',
      'zh-TW': '寫者優先：R2 必須排在寫者後面等待',
    },
    scenario: 'second',
    actions: [...rep(0, 8), ...rep(3, 5), ...rep(1, 2), ...rep(0, 5), ...rep(3, 6), ...rep(1, 6)],
    overtakes: 0,
  },
  {
    id: 'unsafe',
    label: {
      en: 'Readers take no lock: the writer writes while they read',
      'zh-TW': '讀者完全不上鎖：寫者在他們讀取時寫入',
    },
    scenario: 'unsafe',
    actions: rep(3, 1),
    violation: true,
  },
];
