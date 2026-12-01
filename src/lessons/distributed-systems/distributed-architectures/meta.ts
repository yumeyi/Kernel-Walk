import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'distributed-architectures',
  chapter: 'distributed-systems',
  order: 10,
  type: 'sim',
  level: 1,
  title: { en: 'Distributed System Architectures', 'zh-TW': '分散式系統的架構' },
  summary: {
    en: 'Fail nodes in a client–server system, a peer-to-peer network and two kinds of cluster, and watch how each architecture loses — or keeps — its service.',
    'zh-TW':
      '讓主從式系統、對等式（peer-to-peer）網路與兩種叢集中的節點失效，看每一種架構如何失去——或保住——它的服務。',
  },
  tags: [
    'distributed system',
    'client-server',
    'peer-to-peer',
    'cluster',
    'failover',
    'single point of failure',
    'heartbeat',
    '分散式系統',
    '單點故障',
  ],
  prerequisites: ['computing-environments'],
  references: [
    'Tanenbaum, van Steen — Distributed Systems: Principles and Paradigms, 2nd ed.; Pfister — In Search of Clusters, 2nd ed.',
  ],
};

export default meta;
