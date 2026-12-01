import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'segmentation-paging',
  chapter: 'paging',
  order: 80,
  type: 'step',
  level: 3,
  title: {
    en: 'Segmentation with Paging: IA-32',
    'zh-TW': 'Segmentation 加 paging：IA-32',
  },
  summary: {
    en: 'Follow a logical address through the IA-32 segmentation unit (selector, descriptor, limit check, base) and its two-level paging unit to a physical address, including a flat model and the two kinds of fault.',
    'zh-TW':
      '讓邏輯位址走過 IA-32 的 segmentation 單元（選擇子、描述子、界限檢查、基底）與兩層 paging 單元，直到實體位址，包含平坦模型與兩種錯誤。',
  },
  tags: [
    'segmentation',
    'paging',
    'IA-32',
    'descriptor',
    'linear address',
    'GDT',
    '分段', // term-ok: zh search tag
    '分頁', // term-ok: zh search tag
    '線性位址',
    '描述子',
  ],
  prerequisites: ['segmentation', 'hierarchical-paging'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 3 (Protected-Mode Memory Management) and ch. 4 (Paging)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
