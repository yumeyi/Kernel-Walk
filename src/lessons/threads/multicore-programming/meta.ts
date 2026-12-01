import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'multicore-programming',
  chapter: 'threads',
  order: 20,
  type: 'calc',
  level: 2,
  title: { en: 'Multicore Programming & Amdahl’s Law', 'zh-TW': '多核心程式設計與阿姆達爾定律' },
  summary: {
    en: 'Drag the serial fraction and the core count to see how much speedup a program can really get — and why adding cores stops helping.',
    'zh-TW':
      '拖曳程式的序列比例與 CPU 核心數，看程式實際能加速多少，以及為什麼 CPU 核心加到一定程度就沒有幫助了。',
  },
  tags: [
    'multicore',
    'parallelism',
    'concurrency',
    'Amdahl',
    'Gustafson',
    'speedup',
    '多核心',
    '加速比',
  ],
  prerequisites: ['thread-concept'],
  references: [
    'G. Amdahl, “Validity of the single processor approach to achieving large scale computing capabilities”, AFIPS 1967; J. Gustafson, “Reevaluating Amdahl’s Law”, CACM 1988',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
