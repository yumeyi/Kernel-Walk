import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Whether the table is deadlocked after the actions (checked by the engine test). */
  deadlock: boolean;
}

/** Everybody tries to take their first chopstick, then their second. */
const round = (): Action[] => [0, 1, 2, 3, 4, 0, 1, 2, 3, 4].map((thread) => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'naive',
    label: {
      en: 'Everyone grabs the left chopstick first: deadlock',
      'zh-TW': '每個人都先拿左筷子：死結',
    },
    scenario: 'naive',
    actions: round(),
    deadlock: true,
  },
  {
    id: 'asymmetric',
    label: {
      en: 'Same schedule, but odd philosophers start on the right: no deadlock',
      'zh-TW': '同樣的排程，但奇數號哲學家先拿右邊：沒有死結',
    },
    scenario: 'asymmetric',
    actions: round(),
    deadlock: false,
  },
  {
    id: 'ordered',
    label: {
      en: 'Resource ordering: always take the lower-numbered chopstick first',
      'zh-TW': '資源排序：永遠先拿編號較小的筷子',
    },
    scenario: 'ordered',
    actions: round(),
    deadlock: false,
  },
  {
    id: 'room',
    label: {
      en: 'Only four may sit down: the fifth waits at the door',
      'zh-TW': '最多四人入座：第五個人在門口等',
    },
    scenario: 'room',
    actions: round(),
    deadlock: false,
  },
];
