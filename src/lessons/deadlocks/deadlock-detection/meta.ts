import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'deadlock-detection',
  chapter: 'deadlocks',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Deadlock Detection and Recovery', 'zh-TW': '死結偵測與復原' },
  summary: {
    en: 'Let deadlocks happen, then find them: run the detection algorithm on allocation and request matrices, and recover by aborting victims.',
    'zh-TW': '允許死結發生再去找出它：對配置與要求矩陣執行偵測演算法，並以中止犧牲者來復原。',
  },
  tags: [
    'deadlock detection',
    'recovery',
    'victim selection',
    'wait-for graph',
    'allocation matrix',
    '死結偵測',
    '復原',
  ],
  prerequisites: ['resource-allocation-graph'],
  references: ['Coffman, Elphick, Shoshani — System Deadlocks (ACM Computing Surveys, 1971)'],
};

export default meta;
