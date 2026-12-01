import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'normal', label: { en: 'Load, use, unload', 'zh-TW': '載入、使用、卸載' } },
  {
    id: 'missing',
    label: { en: 'Unknown symbol: insmod fails', 'zh-TW': '未知的符號：insmod 失敗' },
  },
  { id: 'busy', label: { en: 'rmmod while in use', 'zh-TW': '使用中時執行 rmmod' } },
];
