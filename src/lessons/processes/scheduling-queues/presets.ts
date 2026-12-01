import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

const s: Action = { kind: 'submit' };
const k = (kind: 'admit' | 'dispatch' | 'timeout' | 'swapOut' | 'swapIn' | 'exit'): Action => ({
  kind,
});
const io = (device: 'disk' | 'net'): Action => ({ kind: 'io', device });
const done = (device: 'disk' | 'net'): Action => ({ kind: 'ioDone', device });

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'long-term',
    label: { en: 'Long-term scheduler limits memory use', 'zh-TW': '長程排程器限制記憶體使用' },
    actions: [
      s,
      s,
      s,
      s,
      k('admit'),
      k('admit'),
      k('admit'),
      k('admit'),
      k('dispatch'),
      k('exit'),
      k('admit'),
    ],
  },
  {
    id: 'cpu-io',
    label: { en: 'CPU and device queues in action', 'zh-TW': 'CPU 與裝置佇列的運作' },
    actions: [
      s,
      s,
      k('admit'),
      k('admit'),
      k('dispatch'),
      io('disk'),
      k('dispatch'),
      k('timeout'),
      done('disk'),
      k('dispatch'),
      k('exit'),
    ],
  },
  {
    id: 'medium-term',
    label: {
      en: 'Medium-term scheduler: swap out to admit another job',
      'zh-TW': '中程排程器：換出一個行程來接納另一個工作',
    },
    actions: [
      s,
      s,
      s,
      s,
      k('admit'),
      k('admit'),
      k('admit'),
      k('admit'),
      k('swapOut'),
      k('admit'),
      k('dispatch'),
      k('exit'),
      k('swapIn'),
    ],
  },
  { id: 'empty', label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' }, actions: [] },
];
