import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'normal', label: { en: 'Frees its memory', 'zh-TW': '有釋放記憶體' } },
  { id: 'leak', label: { en: 'Forgets free()', 'zh-TW': '忘了 free()' } },
];
