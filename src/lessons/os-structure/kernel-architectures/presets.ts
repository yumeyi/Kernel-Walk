import type { Localized } from '@/i18n/locales';
import type { Arch } from './engine';

export const PRESETS: { id: Arch; label: Localized }[] = [
  { id: 'mono', label: { en: 'Monolithic', 'zh-TW': '單體式' } },
  { id: 'layered', label: { en: 'Layered', 'zh-TW': '分層' } },
  { id: 'micro', label: { en: 'Microkernel', 'zh-TW': '微核心' } },
  { id: 'modular', label: { en: 'Modular', 'zh-TW': '模組化' } },
  { id: 'hybrid', label: { en: 'Hybrid', 'zh-TW': '混合式' } },
];
