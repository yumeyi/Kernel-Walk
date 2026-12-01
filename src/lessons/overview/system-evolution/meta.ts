import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'system-evolution',
  chapter: 'overview',
  order: 20,
  type: 'sim',
  level: 1,
  title: { en: 'From Batch to Time-Sharing', 'zh-TW': '從批次到分時' },
  summary: {
    en: 'Run the same three jobs under batch, multiprogramming and time-sharing and compare CPU utilization, turnaround time and response time on a timeline.',
    'zh-TW':
      '讓同樣的三個工作在批次、multiprogramming 與分時系統下執行，在時間軸上比較 CPU 使用率、周轉時間與回應時間。',
  },
  tags: [
    'batch',
    'multiprogramming',
    'time-sharing',
    'CPU utilization',
    'response time',
    '批次',
    // term-ok: Chinese tag kept as a search keyword
    '多元程式',
    '分時',
  ],
  prerequisites: ['what-is-an-os'],
  references: [
    'Corbató, Merwin-Daggett, Daley — An Experimental Time-Sharing System (CTSS), AFIPS Spring Joint Computer Conference, 1962',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
