import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'network-vs-distributed-os',
  chapter: 'distributed-systems',
  order: 20,
  type: 'explorer',
  level: 1,
  title: {
    en: 'Network and Distributed Operating Systems',
    'zh-TW': '網路作業系統與分散式作業系統',
  },
  summary: {
    en: 'Tell a network operating system, where users know which machine they use, from a distributed one that hides the machines, and see how data, computation and processes can be moved between them.',
    'zh-TW':
      '區分使用者知道自己在用哪台機器的網路作業系統，與把機器藏起來的分散式作業系統，並看資料、運算與行程如何在它們之間移動。',
  },
  tags: [
    'network operating system',
    'distributed operating system',
    'transparency',
    'data migration',
    'computation migration',
    'process migration',
    'RPC',
    '分散式作業系統',
    '透明性',
  ],
  prerequisites: ['distributed-architectures'],
  references: [
    'Tanenbaum — Distributed Operating Systems (1995); Milojicic et al. — Process Migration (ACM Computing Surveys, 2000)',
  ],
};

export default meta;
