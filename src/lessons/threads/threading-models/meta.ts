import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'threading-models',
  chapter: 'threads',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Threading Models', 'zh-TW': '多執行緒模型' },
  summary: {
    en: 'Map user threads onto kernel threads (many-to-one, one-to-one, many-to-many, two-level) and watch what a blocking system call stalls and how many cores get used.',
    'zh-TW':
      '把使用者執行緒對應到核心執行緒（多對一、一對一、多對多、雙層），看阻塞式系統呼叫會卡住誰、能用到幾個 CPU 核心。',
  },
  tags: [
    'threads',
    'user thread',
    'kernel thread',
    'many-to-one',
    'one-to-one',
    'many-to-many',
    '執行緒',
    '模型',
  ],
  prerequisites: ['thread-concept', 'multicore-programming'],
  references: [
    'Anderson et al., “Scheduler Activations”, ACM TOCS 10(1), 1992; Linux nptl(7), pthreads(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
