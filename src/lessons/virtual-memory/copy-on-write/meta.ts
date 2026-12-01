import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'copy-on-write',
  chapter: 'virtual-memory',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Copy-on-Write', 'zh-TW': '寫入時複製' },
  summary: {
    en: 'fork() shares every page read-only; the first write to a shared page faults and only then is the page copied. Also zero-fill-on-demand and the cost of an eager copy.',
    'zh-TW':
      'fork() 讓所有 page 以唯讀方式共用；第一次寫入 shared page 才會發生錯誤，並且到那時才複製。也包含需求填零與立即複製的成本。',
  },
  tags: [
    'copy-on-write',
    'fork',
    'zero-fill-on-demand',
    'page fault',
    'reference count',
    '寫入時複製',
    '需求填零',
    '分頁錯誤', // term-ok: zh search alias
  ],
  prerequisites: ['demand-paging', 'page-protection-sharing'],
  references: [
    'Linux man-pages — fork(2)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 23 (Complete Virtual Memory Systems)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
