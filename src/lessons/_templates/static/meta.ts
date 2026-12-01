import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'template-static',
  chapter: 'overview',
  order: 10,
  type: 'calc', // or 'explorer' (explorer lessons may omit engine.test.ts)
  level: 1,
  title: { en: 'Template calculator', 'zh-TW': '範本計算器' },
  summary: { en: 'One sentence for the overview card.', 'zh-TW': '總覽卡片上的一句話說明。' },
  tags: [],
  prerequisites: [],
  references: [],
};

export default meta;
