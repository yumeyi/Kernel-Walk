import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'thrashing',
  chapter: 'virtual-memory',
  order: 80,
  type: 'sim',
  level: 2,
  title: { en: 'Thrashing, Working Sets and PFF', 'zh-TW': 'Thrashing、工作集與 PFF' },
  summary: {
    en: 'See CPU utilization collapse as multiprogramming grows, track working-set sizes with a sliding window, and control frame allocation by page-fault frequency.',
    'zh-TW':
      '觀察 degree of multiprogramming 增加時 CPU 使用率崩潰，用滑動視窗追蹤工作集大小，並以 page fault 頻率控制 frame allocation。',
  },
  tags: [
    'thrashing',
    'working set',
    'PFF',
    'locality',
    'multiprogramming',
    '輾轉', // term-ok: zh search alias
    '工作集',
    '區域性',
  ],
  prerequisites: ['frame-allocation'],
  references: [
    'Denning — The Working Set Model for Program Behavior, CACM 11(5), 1968',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, §22.11 (Thrashing)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
