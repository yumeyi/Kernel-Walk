import type { Localized } from '@/i18n/locales';
import type { Action, Mode, ThreadId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  mode: Mode;
  actions: Action[];
  /** Expected final counter value (checked by the engine test). */
  final?: number;
}

const seq = (...threads: ThreadId[]): Action[] => threads.map((thread) => ({ thread }));

export const PRESETS: Preset[] = [
  {
    id: 'serial',
    label: {
      en: 'One after the other → 7 (correct)',
      'zh-TW': '一個做完再換另一個 → 7（正確）',
    },
    mode: 'race',
    actions: seq(0, 0, 0, 1, 1, 1),
    final: 7,
  },
  {
    id: 'lost-increment',
    label: {
      en: 'Both load 7, T2 stores last → 6 (T1’s update is lost)',
      'zh-TW': '兩者都讀到 7、T2 最後寫入 → 6（T1 的更新遺失）',
    },
    mode: 'race',
    actions: seq(0, 1, 0, 1, 0, 1),
    final: 6,
  },
  {
    id: 'lost-decrement',
    label: {
      en: 'Both load 7, T1 stores last → 8 (T2’s update is lost)',
      'zh-TW': '兩者都讀到 7、T1 最後寫入 → 8（T2 的更新遺失）',
    },
    mode: 'race',
    actions: seq(0, 1, 0, 1, 1, 0),
    final: 8,
  },
  {
    id: 'mutex',
    label: {
      en: 'With a mutex: T2 is blocked until T1 unlocks → 7',
      'zh-TW': '加上互斥鎖：T2 阻塞中，直到 T1 解鎖 → 7',
    },
    mode: 'mutex',
    actions: seq(0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1),
    final: 7,
  },
  {
    id: 'blank',
    label: { en: 'Blank slate (choose the schedule yourself)', 'zh-TW': '空白（自己決定排程）' },
    mode: 'race',
    actions: [],
  },
];
