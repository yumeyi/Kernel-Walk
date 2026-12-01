import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'os-services',
  chapter: 'overview',
  order: 40,
  type: 'explorer',
  level: 1,
  title: {
    en: 'OS Services and “Mechanism vs. Policy”',
    'zh-TW': '作業系統服務與「機制／政策」分離',
  },
  summary: {
    en: 'Tour the services an operating system offers to users and to the system itself, then see mechanism and policy separated: one timer mechanism, many quantum policies, very different trade-offs.',
    'zh-TW':
      '瀏覽作業系統提供給使用者與系統本身的服務，再看機制與政策如何分離：同一個計時器機制搭配不同的時間配額政策，取捨大不相同。',
  },
  tags: [
    'OS services',
    'mechanism',
    'policy',
    'system calls',
    'accounting',
    'protection',
    'time slice',
    '機制',
    '政策',
    'OS 服務',
  ],
  prerequisites: ['what-is-an-os'],
  references: [
    'Levin et al. — Policy/Mechanism Separation in Hydra, SOSP 1975',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
