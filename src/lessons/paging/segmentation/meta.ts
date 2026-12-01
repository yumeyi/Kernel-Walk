import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'segmentation',
  chapter: 'paging',
  order: 70,
  type: 'sim',
  level: 2,
  title: { en: 'Segmentation', 'zh-TW': 'Segmentation' },
  summary: {
    en: 'Translate two-dimensional logical addresses (segment, offset) with a segment table: check the table length and the limit, add the base, and watch segments of two processes share physical memory.',
    'zh-TW':
      '用 segment table 轉換二維的邏輯位址（segment，位移）：檢查 segment table 長度與界限、加上基底，並觀察兩個行程如何共享實體記憶體中的 segment。',
  },
  tags: [
    'segmentation',
    'segment table',
    'base',
    'limit',
    'external fragmentation',
    '分段', // term-ok: zh search tag
    '段表', // term-ok: zh search tag
    '基底',
    '界限',
  ],
  prerequisites: ['paging-translation', 'contiguous-allocation'],
  references: [
    'Daley, Dennis — Virtual Memory, Processes, and Sharing in MULTICS, CACM 11(5), 1968',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 16 (Segmentation)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
