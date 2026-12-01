import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'access-matrix',
  chapter: 'protection',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'The Access Matrix', 'zh-TW': '存取矩陣' },
  summary: {
    en: 'Edit a matrix of domains and objects and see how switch, copy (*), owner and control rights decide who may do what — and who may change the matrix itself.',
    'zh-TW':
      '操作由 domain 與物件組成的矩陣，看 switch、copy（*）、owner 與 control 權利如何決定誰能做什麼，以及誰能修改矩陣本身。',
  },
  tags: [
    'access matrix',
    'domain',
    'switch',
    'copy right',
    'owner',
    'control',
    'protection',
    '存取矩陣',
    '保護域', // term-ok: zh search alias
  ],
  prerequisites: ['protection-domains'],
  references: [
    'Lampson — Protection (ACM Operating Systems Review, 1974); Harrison, Ruzzo, Ullman — Protection in Operating Systems (CACM, 1976)',
  ],
};

export default meta;
