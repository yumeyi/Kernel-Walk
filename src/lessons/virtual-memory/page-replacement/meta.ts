import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'page-replacement',
  chapter: 'virtual-memory',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Page Replacement Simulator', 'zh-TW': 'Page replacement 模擬器' },
  summary: {
    en: 'Run a reference string through FIFO, OPT, LRU, clock, enhanced second chance, aging and counting algorithms and compare their page faults.',
    'zh-TW':
      '把參照字串交給 FIFO、OPT、LRU、clock、增強型第二次機會、aging 與計數式演算法，比較它們的 page fault 次數。',
  },
  tags: [
    'page replacement',
    'fifo',
    'lru',
    'opt',
    'clock',
    'second chance',
    'dirty bit',
    '分頁置換', // term-ok: zh search alias
  ],
  prerequisites: ['demand-paging'],
  references: [
    'Belady — A Study of Replacement Algorithms for a Virtual-Storage Computer, IBM Systems Journal 5(2), 1966',
    'Belady, Nelson, Shedler — An Anomaly in Space-Time Characteristics of Certain Programs Running in a Paging Machine, CACM 12(6), 1969',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 22 (Beyond Physical Memory: Policies)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
