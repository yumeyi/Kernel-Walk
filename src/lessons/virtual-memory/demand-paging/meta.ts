import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'demand-paging',
  chapter: 'virtual-memory',
  order: 10,
  type: 'step',
  level: 2,
  title: { en: 'Demand Paging and Page Faults', 'zh-TW': 'Demand paging 與 page fault' },
  summary: {
    en: 'Follow a page fault from the trap to the restarted instruction: legality check, free frame or victim, disk read, page-table update. Includes pure demand paging and an illegal reference.',
    'zh-TW':
      '跟著 page fault 從陷入核心走到重新執行的指令：合法性檢查、空閒 frame 或犧牲者、磁碟讀取、更新 page table。包含純 demand paging 與非法參照。',
  },
  tags: [
    'demand paging',
    'page fault',
    'valid bit',
    'virtual memory',
    'restart',
    '需求分頁', // term-ok: zh search alias
    '分頁錯誤', // term-ok: zh search alias
    '虛擬記憶體',
  ],
  prerequisites: ['paging-translation', 'page-protection-sharing'],
  references: [
    'Kilburn, Edwards, Lanigan, Sumner — One-Level Storage System, IRE Transactions on Electronic Computers EC-11(2), 1962',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 21 (Beyond Physical Memory: Mechanisms), “The Page Fault”',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
