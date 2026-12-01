import type { Localized } from '@/i18n/locales';
import type { Action, Config } from './engine';

const send: Action = { kind: 'send' };
const q: Action = { kind: 'receive', who: 'Q' };
const r: Action = { kind: 'receive', who: 'R' };

export const PRESETS: { id: string; label: Localized; cfg: Config; actions: Action[] }[] = [
  {
    id: 'rendezvous',
    label: { en: 'Rendezvous: capacity 0, both blocking', 'zh-TW': '會合：容量 0，兩邊都阻塞' },
    cfg: { addressing: 'direct', blockingSend: true, blockingReceive: true, capacity: 0 },
    actions: [send, q, q, send],
  },
  {
    id: 'bounded',
    label: {
      en: 'Bounded buffer of 2: the third send blocks',
      'zh-TW': '容量 2 的有限緩衝區：第三次 send 會阻塞',
    },
    cfg: { addressing: 'direct', blockingSend: true, blockingReceive: true, capacity: 2 },
    actions: [send, send, send, q, q, q],
  },
  {
    id: 'nonblocking',
    label: {
      en: 'Non-blocking: send fails when full, receive finds nothing',
      'zh-TW': '非阻塞：滿了 send 就失敗，receive 收不到東西',
    },
    cfg: { addressing: 'direct', blockingSend: false, blockingReceive: false, capacity: 2 },
    actions: [q, send, send, send, q, q, q],
  },
  {
    id: 'mailbox',
    label: { en: 'Mailbox: two receivers share it', 'zh-TW': '信箱：兩個接收者共用' },
    cfg: {
      addressing: 'indirect',
      blockingSend: true,
      blockingReceive: true,
      capacity: 'unbounded',
    },
    actions: [q, r, send, send, send, r, q],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    cfg: { addressing: 'direct', blockingSend: true, blockingReceive: true, capacity: 2 },
    actions: [],
  },
];
