import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'chain',
    label: {
      en: 'A causal chain across three processes',
      'zh-TW': '橫跨三個行程的因果鏈',
    },
    input: {
      processes: 3,
      events: [
        { id: 'a', p: 0, kind: 'send', msg: 'm1' },
        { id: 'b', p: 1, kind: 'recv', msg: 'm1' },
        { id: 'c', p: 1, kind: 'send', msg: 'm2' },
        { id: 'd', p: 2, kind: 'recv', msg: 'm2' },
        { id: 'e', p: 2, kind: 'local' },
      ],
    },
  },
  {
    id: 'concurrent',
    label: {
      en: 'Concurrent events get ordered anyway',
      'zh-TW': '並行的事件還是被排出了順序',
    },
    input: {
      processes: 2,
      events: [
        { id: 'a', p: 0, kind: 'local' },
        { id: 'b', p: 0, kind: 'send', msg: 'm1' },
        { id: 'c', p: 0, kind: 'local' },
        { id: 'd', p: 1, kind: 'local' },
        { id: 'e', p: 1, kind: 'recv', msg: 'm1' },
        { id: 'f', p: 1, kind: 'local' },
      ],
    },
  },
  {
    id: 'catchup',
    label: {
      en: 'A slow process jumps ahead on receiving a message',
      'zh-TW': '慢的行程在收到訊息時一口氣跳上去',
    },
    input: {
      processes: 3,
      events: [
        { id: 'a', p: 0, kind: 'local' },
        { id: 'b', p: 0, kind: 'local' },
        { id: 'c', p: 0, kind: 'local' },
        { id: 'd', p: 0, kind: 'send', msg: 'm1' },
        { id: 'e', p: 1, kind: 'local' },
        { id: 'f', p: 1, kind: 'recv', msg: 'm1' },
        { id: 'g', p: 2, kind: 'local' },
        { id: 'h', p: 1, kind: 'send', msg: 'm2' },
        { id: 'i', p: 2, kind: 'recv', msg: 'm2' },
      ],
    },
  },
];
