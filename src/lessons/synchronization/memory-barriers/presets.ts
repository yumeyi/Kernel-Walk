import type { Localized } from '@/i18n/locales';
import type { Action, Model, ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  model: Model;
  fence: boolean;
  actions: Action[];
}

const s = (thread: 0 | 1): Action => ({ kind: 'step', thread });
const d = (thread: 0 | 1): Action => ({ kind: 'drain', thread });

export const PRESETS: Preset[] = [
  {
    id: 'sb',
    label: {
      en: 'Store buffering: both loads read 0 although both stores ran first',
      'zh-TW': 'Store buffer：兩個 store 都先執行了，兩個 load 卻都讀到 0',
    },
    scenario: 'sb',
    model: 'tso',
    fence: false,
    actions: [s(0), s(1), s(0), s(1), d(0), d(1)],
  },
  {
    id: 'sb-fence',
    label: {
      en: 'The same program with mfence: the 0/0 outcome is gone',
      'zh-TW': '同樣的程式加上 mfence：0/0 的結果消失了',
    },
    scenario: 'sb',
    model: 'tso',
    fence: true,
    actions: [s(0), s(1), d(0), d(1), s(0), s(1), s(0), s(1)],
  },
  {
    id: 'peterson',
    label: {
      en: 'Peterson on a store-buffer CPU: both threads enter the critical section',
      'zh-TW': '在有 store buffer 的 CPU 上跑 Peterson：兩個執行緒都進入臨界區',
    },
    scenario: 'peterson',
    model: 'tso',
    fence: false,
    actions: [s(0), s(0), s(0), s(0), s(1), s(1), s(1), s(1)],
  },
  {
    id: 'peterson-sc',
    label: {
      en: 'The same steps under sequential consistency: T1 enters, T2 cannot',
      'zh-TW': '在循序一致性下做同樣的步驟：T1 進入臨界區，T2 進不去',
    },
    scenario: 'peterson',
    model: 'sc',
    fence: false,
    actions: [s(0), s(0), s(0), s(0), s(1), s(1), s(1), s(1)],
  },
];
