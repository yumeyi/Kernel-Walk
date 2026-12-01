import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'page-size',
  chapter: 'paging',
  order: 20,
  type: 'calc',
  level: 2,
  title: { en: 'Page Size and Page-Table Size', 'zh-TW': 'Page size 與 page table 大小' },
  summary: {
    en: 'Work out how many pages, frames and address bits a design has, how big its flat page table is, and where the page size that balances table overhead against wasted space lies.',
    'zh-TW':
      '算出一個設計有多少 page、多少 frame、各欄位幾個位元、單層 page table 多大，並找出能在 page table overhead 與浪費空間之間取得平衡的 page size。',
  },
  tags: [
    'page size',
    'page table',
    'internal fragmentation',
    'offset',
    'frame',
    '分頁大小', // term-ok: zh search tag
    '頁表', // term-ok: zh search tag
    '內部碎片',
  ],
  prerequisites: ['paging-translation'],
  references: [
    'Arm — Architecture Reference Manual ARMv7-A and ARMv7-R edition, ch. B3 (Virtual Memory System Architecture, Long-descriptor translation table format)',
    'Tanenbaum, Bos — Modern Operating Systems, 4th ed., §3.5.3 (Page Size)',
  ],
};

export default meta;
