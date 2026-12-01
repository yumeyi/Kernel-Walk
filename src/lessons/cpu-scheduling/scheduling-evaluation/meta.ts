import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'scheduling-evaluation',
  chapter: 'cpu-scheduling',
  order: 120,
  type: 'calc',
  level: 2,
  title: { en: 'Scheduling Algorithm Evaluation', 'zh-TW': '排程演算法評估' },
  summary: {
    en: 'Compare deterministic modeling, Little’s law (n = λ × W), M/M/1 queueing curves, simulation, and real-system measurement.',
    'zh-TW':
      '比較確定性模型、利特爾法則（n = λ × W）、M/M/1 排隊論曲線、模擬與實機實作四種評估方法。',
  },
  tags: [
    'evaluation',
    "Little's law",
    'queueing',
    'M/M/1',
    'deterministic modeling',
    'simulation',
    '評估',
    '利特爾法則',
  ],
  prerequisites: ['cpu-scheduler', 'quantum-tradeoff'],
  references: [
    'Little, J. D. C. — “A Proof for the Queuing Formula: L = λW” (Operations Research 1961)',
  ],
};

export default meta;
