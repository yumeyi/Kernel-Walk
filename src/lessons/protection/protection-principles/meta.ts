import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'protection-principles',
  chapter: 'protection',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'Protection Principles', 'zh-TW': '保護原則' },
  summary: {
    en: 'Separate mechanism from policy, then walk through least privilege, need-to-know, compartmentalization and separation of duties with concrete operating-system examples.',
    'zh-TW':
      '先區分機制與政策，再以具體的作業系統例子逐一認識最小權限、需知原則、隔間化與職責分離。',
  },
  tags: [
    'protection',
    'mechanism',
    'policy',
    'least privilege',
    'need-to-know',
    'compartmentalization',
    '保護',
    '最小權限',
  ],
  prerequisites: ['dual-mode', 'file-permissions'],
  references: [
    'Saltzer & Schroeder — The Protection of Information in Computer Systems (Proc. IEEE, 1975)',
  ],
};

export default meta;
