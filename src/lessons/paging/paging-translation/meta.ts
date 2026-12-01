import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'paging-translation',
  chapter: 'paging',
  order: 10,
  type: 'sim',
  level: 2,
  title: { en: 'Paging Address Translation', 'zh-TW': 'Paging 位址轉換' },
  summary: {
    en: 'Split a logical address into page number and offset, look the page up in the page table and assemble the physical address bit by bit.',
    'zh-TW': '把邏輯位址切成 page number 與位移量，查 page table，再逐位元組出實體位址。',
  },
  tags: [
    'paging',
    'page table',
    'address translation',
    'frame',
    'offset',
    '分頁', // term-ok: zh search tag
    '頁表', // term-ok: zh search tag
    '位址轉換',
  ],
  prerequisites: ['address-spaces'],
  references: [
    'Kilburn, Edwards, Lanigan, Sumner — One-Level Storage System, IRE Transactions on Electronic Computers EC-11(2), 1962',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 18 (Paging: Introduction)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
