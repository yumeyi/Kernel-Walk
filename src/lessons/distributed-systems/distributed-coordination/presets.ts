import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'central',
    label: { en: 'Centralized coordinator', 'zh-TW': '集中式協調者' },
    input: { algo: 'central', n: 5 },
  },
  {
    id: 'ricart',
    label: { en: 'Ricart–Agrawala (timestamps)', 'zh-TW': 'Ricart–Agrawala（時間戳記）' },
    input: { algo: 'ricart', n: 5 },
  },
  {
    id: 'token',
    label: { en: 'Token ring', 'zh-TW': '權杖環' },
    input: { algo: 'token', n: 5 },
  },
  {
    id: 'bully',
    label: {
      en: 'Election: the coordinator crashed (bully)',
      'zh-TW': '選舉：協調者當機（霸道選舉）',
    },
    input: { algo: 'bully', n: 5 },
  },
];
