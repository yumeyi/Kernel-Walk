import type { Localized } from '@/i18n/locales';
import type { Action, Impl, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  impl: Impl;
  actions: Action[];
}

const seq = (...threads: number[]): Action[] => threads.map((thread) => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'mutex',
    label: {
      en: 'Mutual exclusion: T2 sleeps until T1 signals',
      'zh-TW': '互斥：T2 睡眠，直到 T1 發出 signal',
    },
    scenario: 'mutex',
    impl: 'blocking',
    actions: seq(0, 1, 0, 0, 1, 1),
  },
  {
    id: 'pool',
    label: {
      en: 'Counting semaphore: two resources, three threads',
      'zh-TW': '計數號誌：兩個資源、三個執行緒',
    },
    scenario: 'pool',
    impl: 'blocking',
    actions: seq(0, 1, 2, 0, 0, 1, 1, 2, 2),
  },
  {
    id: 'order',
    label: {
      en: 'Ordering: B must wait for A (initial value 0)',
      'zh-TW': '順序控制：B 必須等 A（初始值為 0）',
    },
    scenario: 'order',
    impl: 'blocking',
    actions: seq(1, 0, 0, 1),
  },
  {
    id: 'deadlock',
    label: {
      en: 'Two semaphores taken in opposite order: deadlock',
      'zh-TW': '兩個號誌以相反順序取得：死結',
    },
    scenario: 'deadlock',
    impl: 'blocking',
    actions: seq(0, 1, 0, 1),
  },
  {
    id: 'spin',
    label: {
      en: 'Busy-waiting version of mutual exclusion: T2 burns CPU',
      'zh-TW': '忙碌等待版本的互斥：T2 自旋浪費 CPU',
    },
    scenario: 'mutex',
    impl: 'spin',
    actions: seq(0, 1, 1, 1, 1, 0, 0),
  },
];
