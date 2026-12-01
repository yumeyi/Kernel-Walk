import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Whether mutual exclusion is broken after the actions (checked by the engine test). */
  violation: boolean;
}

const seq = (...threads: number[]): Action[] => threads.map((thread) => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'broken',
    label: {
      en: 'Test, then set: both threads see the lock free and enter',
      'zh-TW': '先檢查再設定：兩個執行緒都看到鎖是空的，一起進入',
    },
    scenario: 'broken',
    actions: seq(0, 1, 0, 1),
    violation: true,
  },
  {
    id: 'tas',
    label: {
      en: 'Test-and-set: the second thread spins until the lock is released',
      'zh-TW': 'Test-and-set：第二個執行緒自旋，直到鎖被釋放',
    },
    scenario: 'tas',
    actions: seq(0, 1, 1, 1, 0, 0, 1),
    violation: false,
  },
  {
    id: 'starve',
    label: {
      en: 'Test-and-set gives no fairness: T2 and T3 keep winning while T1 spins',
      'zh-TW': 'Test-and-set 不保證公平：T1 自旋時，T2 與 T3 一直搶贏',
    },
    scenario: 'tas',
    actions: seq(1, 0, 1, 1, 2, 0, 2, 2, 1, 0, 1, 1, 2, 0, 2, 2),
    violation: false,
  },
  {
    id: 'ticket',
    label: {
      en: 'Ticket lock: T2’s second round queues behind T1',
      'zh-TW': '票號鎖：T2 的第二回合排在 T1 後面',
    },
    scenario: 'ticket',
    actions: seq(1, 0, 2, 1, 0, 2, 1, 1, 1, 0),
    violation: false,
  },
];
