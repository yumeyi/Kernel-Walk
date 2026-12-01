import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'resource-allocation-graph',
  chapter: 'deadlocks',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Resource-Allocation Graphs', 'zh-TW': '資源配置圖' },
  summary: {
    en: 'Draw processes, resources and request/assignment edges, find cycles automatically, and learn why a cycle by itself proves deadlock only when every resource on it has a single instance.',
    'zh-TW':
      '畫出行程、資源與請求／配置邊，自動找出環，並了解為什麼只有在環上每種資源都只有一個實例時，光憑環就能斷定死結。',
  },
  tags: [
    'resource allocation graph',
    'RAG',
    'cycle',
    'deadlock',
    'graph reduction',
    '資源配置圖',
    '死結',
  ],
  prerequisites: ['deadlock-conditions'],
  references: ['Holt — Some Deadlock Properties of Computer Systems (ACM Computing Surveys, 1972)'],
};

export default meta;
