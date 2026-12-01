import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'bankers-algorithm',
  chapter: 'deadlocks',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Deadlock Avoidance: Banker’s Algorithm', 'zh-TW': '死結避免：銀行家演算法' },
  summary: {
    en: 'Edit the Allocation, Max and Available matrices, watch the safety algorithm search for a safe sequence, and test whether a resource request can be granted.',
    'zh-TW':
      '編輯 Allocation、Max 與 Available 矩陣，觀察安全性演算法尋找安全序列，並測試資源請求能否被核准。',
  },
  tags: ['deadlock', 'banker', 'safe state', 'safety algorithm', 'avoidance', '死結', '安全狀態'],
  prerequisites: ['deadlock-prevention'],
  references: [
    'Dijkstra — Cooperating Sequential Processes (EWD 123, 1965), the banker’s algorithm',
  ],
};

export default meta;
