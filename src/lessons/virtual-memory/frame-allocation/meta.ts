import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'frame-allocation',
  chapter: 'virtual-memory',
  order: 70,
  type: 'calc',
  level: 2,
  title: { en: 'Frame Allocation', 'zh-TW': 'Frame allocation' },
  summary: {
    en: 'Split a fixed pool of frames among processes: the architectural minimum, equal, proportional and priority allocation, and global versus local replacement.',
    'zh-TW':
      '把固定數量的 frame 分給多個行程：硬體決定的最少數量、平均、比例與優先權配置，以及全域與區域置換。',
  },
  tags: [
    'frame allocation',
    'minimum frames',
    'proportional allocation',
    'global replacement',
    'local replacement',
    '頁框配置', // term-ok: zh search alias
    '全域置換',
    '區域置換',
  ],
  prerequisites: ['page-replacement'],
  references: [
    'Denning — Thrashing: Its Causes and Prevention, AFIPS Fall Joint Computer Conference, 1968',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 22 (Beyond Physical Memory: Policies)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
