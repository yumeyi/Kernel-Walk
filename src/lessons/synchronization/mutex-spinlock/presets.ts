import type { Localized } from '@/i18n/locales';
import type { LockInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: LockInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'short',
    label: {
      en: 'Tiny critical section (0.5 µs): spin',
      'zh-TW': '很短的臨界區（0.5 µs）：自旋',
    },
    input: { waitUs: 0.5, switchUs: 2, holderRunning: true },
  },
  {
    id: 'long',
    label: {
      en: 'Long critical section (300 µs): sleep',
      'zh-TW': '很長的臨界區（300 µs）：睡眠',
    },
    input: { waitUs: 300, switchUs: 2, holderRunning: true },
  },
  {
    id: 'edge',
    label: {
      en: 'Just past the break-even point: spin-then-block is twice as costly as the best',
      'zh-TW': '剛好超過損益平衡點：先自旋再睡眠的成本是最佳的兩倍',
    },
    input: { waitUs: 4.1, switchUs: 2, holderRunning: true },
  },
  {
    id: 'preempted',
    label: {
      en: 'The holder was preempted (or there is one CPU): spinning is pointless',
      'zh-TW': '持有者被搶占（或只有一顆 CPU）：自旋沒有意義',
    },
    input: { waitUs: 1, switchUs: 2, holderRunning: false },
  },
];
