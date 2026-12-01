import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'cold', label: { en: 'Cold caches', 'zh-TW': '快取是冷的' } },
  { id: 'dcache', label: { en: 'Path cached, data not', 'zh-TW': '路徑已快取、資料沒有' } },
  { id: 'hot', label: { en: 'Everything cached', 'zh-TW': '全部都在快取裡' } },
];
