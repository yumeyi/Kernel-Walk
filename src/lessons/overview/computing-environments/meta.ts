import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'computing-environments',
  chapter: 'overview',
  order: 30,
  type: 'explorer',
  level: 1,
  title: { en: 'Computing Environments and System Types', 'zh-TW': '計算環境與系統類型' },
  summary: {
    en: 'Explore multiprocessor, cluster and distributed systems, real-time and general-purpose timing, and embedded, mobile and cloud deployments — then pick the right system type for a scenario.',
    'zh-TW':
      '探索多處理器、叢集與分散式系統、即時與通用的時間需求，以及嵌入式、行動與雲端部署，並替各種情境挑選適合的系統類型。',
  },
  tags: [
    'multiprocessor',
    'cluster',
    'distributed',
    'real-time',
    'embedded',
    'mobile',
    'cloud',
    'client-server',
    'peer-to-peer',
    '即時系統',
    '叢集',
  ],
  prerequisites: ['what-is-an-os'],
  references: [
    'Liu — Real-Time Systems, Prentice Hall, 2000 (hard vs soft real-time)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
