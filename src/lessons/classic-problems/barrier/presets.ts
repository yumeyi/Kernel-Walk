import type { Localized } from '@/i18n/locales';
import type { Action, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  actions: Action[];
  /** Whether a thread is two rounds ahead of another after the actions (checked by the engine test). */
  violation: boolean;
}

const rep = (thread: number, n: number): Action[] => Array.from({ length: n }, () => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'correct',
    label: {
      en: 'Two threads wait; the third one opens the barrier for everybody',
      'zh-TW': '兩個執行緒在等待；第三個執行緒替所有人開啟屏障',
    },
    scenario: 'correct',
    actions: [...rep(0, 6), ...rep(1, 6), ...rep(2, 9)],
    violation: false,
  },
  {
    id: 'broken',
    label: {
      en: 'No generation counter: in round 2 T1 runs straight through and laps T2',
      'zh-TW': '沒有世代計數器：第 2 回合 T1 一路直通，超前了 T2',
    },
    scenario: 'broken',
    actions: [...rep(0, 5), ...rep(1, 5), ...rep(2, 6), ...rep(0, 11)],
    violation: true,
  },
];
