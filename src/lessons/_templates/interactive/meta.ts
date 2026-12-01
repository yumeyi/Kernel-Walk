import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'template-interactive',
  chapter: 'overview',
  order: 20,
  type: 'sim',
  level: 1,
  title: { en: 'Interactive action-trace template', 'zh-TW': '互動事件型模擬器範本' },
  summary: {
    en: 'Template for user-driven interleaving or command-sequence simulators.',
    'zh-TW': '適用於手動交錯指令或操作序列模擬器的範本。',
  },
  tags: ['template'],
  prerequisites: [],
  references: ['Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.'],
};

export default meta;
