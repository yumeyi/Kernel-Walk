import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'live-migration',
  chapter: 'virtualization',
  order: 60,
  type: 'sim',
  level: 3,
  title: { en: 'Live Migration', 'zh-TW': '即時遷移（live migration）' },
  summary: {
    en: 'Move a running VM between hosts with pre-copy: copy all memory, re-copy what changed round after round, then pause briefly for the last few pages — and see when the copy converges and when it never does.',
    'zh-TW':
      '以 pre-copy 在主機之間搬移執行中的 VM：先複製所有記憶體，再一輪一輪地複製被改過的部分，最後短暫暫停複製最後幾個 page——並看複製何時會收斂、何時永遠不會。',
  },
  tags: [
    'live migration',
    'pre-copy',
    'post-copy',
    'dirty pages',
    'downtime',
    'auto-converge',
    'vMotion',
    '即時遷移',
    '停機時間',
  ],
  prerequisites: ['vm-memory'],
  references: [
    'Clark et al. — Live Migration of Virtual Machines (NSDI 2005); QEMU documentation — Live Migration (pre-copy, post-copy, auto-converge)',
  ],
};

export default meta;
