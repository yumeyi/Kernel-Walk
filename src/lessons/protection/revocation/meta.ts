import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'revocation',
  chapter: 'protection',
  order: 50,
  type: 'sim',
  level: 3,
  title: { en: 'Revoking Access Rights', 'zh-TW': '存取權利的撤銷' },
  summary: {
    en: 'Hand out capabilities, copy them onward, then revoke — and replay the same actions under reacquisition, back-pointers, indirection and keys to see which methods are immediate, selective or general.',
    'zh-TW':
      '發出 capability、讓它被轉手複製，再加以撤銷；並用同一串動作重播於重新取得、反向指標、間接參照與鑰匙四種方法，看哪些是立即的、選擇性的或全面的。',
  },
  tags: [
    'revocation',
    'capability',
    'back-pointers',
    'indirection',
    'keys',
    'reacquisition',
    '撤銷',
    '能力',
  ],
  prerequisites: ['access-matrix-implementation'],
  references: [
    'Redell — Naming and Protection in Extendible Operating Systems (PhD thesis, UC Berkeley, 1974; MIT Project MAC TR-140); Levy — Capability-Based Computer Systems (Digital Press, 1984)',
  ],
};

export default meta;
