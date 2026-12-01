import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'template-trace', // folder name; kebab-case; becomes the URL
  chapter: 'overview', // a chapter id from parts.ts
  order: 10,
  type: 'sim', // or 'step'
  level: 1,
  title: { en: 'Template lesson', 'zh-TW': '範本課程' },
  summary: { en: 'One sentence for the overview card.', 'zh-TW': '總覽卡片上的一句話說明。' },
  tags: [],
  prerequisites: [],
  references: [],
};

export default meta;
