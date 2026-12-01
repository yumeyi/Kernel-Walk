import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'beladys-anomaly',
  chapter: 'virtual-memory',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Belady’s Anomaly and Stack Algorithms', 'zh-TW': 'Belady 異常與 stack 演算法' },
  summary: {
    en: 'Plot page faults against the number of frames for FIFO, LRU and OPT, find reference strings where more memory means more faults, and see why LRU and OPT can never do that.',
    'zh-TW':
      '畫出 FIFO、LRU 與 OPT 的 page fault 次數相對於 frame 數的曲線，找出記憶體變多反而錯誤變多的參照字串，並看看為什麼 LRU 與 OPT 絕不會這樣。',
  },
  tags: [
    'Belady anomaly',
    'stack algorithm',
    'inclusion property',
    'FIFO',
    'LRU',
    'OPT',
    '分頁置換', // term-ok: zh search alias
    '堆疊演算法', // term-ok: zh search alias
  ],
  prerequisites: ['page-replacement'],
  references: [
    'Belady, Nelson, Shedler — An Anomaly in Space-Time Characteristics of Certain Programs Running in a Paging Machine, CACM 12(6), 1969',
    'Mattson, Gecsei, Slutz, Traiger — Evaluation Techniques for Storage Hierarchies, IBM Systems Journal 9(2), 1970',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
