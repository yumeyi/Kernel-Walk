import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId, Who } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  capacity: number;
  actions: Action[];
  expect: 'clean' | 'deadlock' | 'overflow';
}

const rep = (who: Who, n: number): Action[] => Array.from({ length: n }, () => ({ who }));

export const PRESETS: Preset[] = [
  {
    id: 'correct',
    label: {
      en: 'Producer fills a 3-slot buffer and sleeps; the consumer wakes it',
      'zh-TW': '生產者填滿 3 格緩衝區後睡眠，消費者把它喚醒',
    },
    scenario: 'correct',
    capacity: 3,
    actions: [...rep(0, 20), ...rep(1, 6), ...rep(0, 4), ...rep(1, 6)],
    expect: 'clean',
  },
  {
    id: 'deadlock',
    label: {
      en: 'Producer takes the mutex before waiting for a free slot: deadlock',
      'zh-TW': '生產者先拿互斥鎖才等空格：死結',
    },
    scenario: 'deadlock',
    capacity: 3,
    actions: [...rep(0, 21), ...rep(1, 2)],
    expect: 'deadlock',
  },
  {
    id: 'overflow',
    label: {
      en: 'No “empty” semaphore: the producer overwrites unread items',
      'zh-TW': '沒有 empty 號誌：生產者覆寫了尚未被讀取的項目',
    },
    scenario: 'overflow',
    capacity: 3,
    actions: rep(0, 20),
    expect: 'overflow',
  },
];
