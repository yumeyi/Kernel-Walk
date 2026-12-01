import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'rpc',
  chapter: 'ipc',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Remote Procedure Calls', 'zh-TW': '遠端程序呼叫（RPC）' },
  summary: {
    en: 'Follow a remote call through stubs and marshaling, see why byte order matters, and compare at-least-once, at-most-once and exactly-once semantics when requests or replies are lost and retransmitted.',
    'zh-TW':
      '跟著一次遠端呼叫經過 stub 與 marshaling，看位元組順序為何重要，並比較請求或回覆遺失、重送時的至少一次（at-least-once）、至多一次（at-most-once）與 exactly-once 語意。',
  },
  tags: [
    'RPC',
    'stub',
    'marshaling',
    'endianness',
    'at-most-once',
    'at-least-once',
    'exactly-once',
    'idempotent',
    'retransmission',
    '遠端程序呼叫',
  ],
  prerequisites: ['sockets', 'message-passing'],
  references: [
    'Birrell, Nelson — Implementing Remote Procedure Calls, ACM TOCS 2(1), 1984; Tanenbaum, van Steen — Distributed Systems, ch. 4',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
