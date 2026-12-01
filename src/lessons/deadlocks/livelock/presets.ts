import type { Localized } from '@/i18n/locales';
import type { Mode } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  mode: Mode;
  seed: number;
  /** Whether the threads are still livelocked at the end (checked by the engine test). */
  livelock: boolean;
}

export const PRESETS: Preset[] = [
  {
    id: 'fixed',
    label: {
      en: 'Both back off for exactly 1 tick: the same four ticks repeat forever',
      'zh-TW': '兩者都剛好退避 1 個 tick：同樣的四個 tick 永遠重複',
    },
    mode: 'fixed',
    seed: 0,
    livelock: true,
  },
  {
    id: 'random',
    label: {
      en: 'Random back-off (seed 1): the symmetry breaks after one round',
      'zh-TW': '隨機退避（種子 1）：一個回合後對稱就被打破',
    },
    mode: 'random',
    seed: 1,
    livelock: false,
  },
  {
    id: 'asymmetric',
    label: {
      en: 'T2 always waits one tick longer: no randomness needed',
      'zh-TW': 'T2 永遠多等一個 tick：不需要隨機',
    },
    mode: 'asymmetric',
    seed: 0,
    livelock: false,
  },
];
