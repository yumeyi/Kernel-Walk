import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'loop', label: { en: 'fork() in a loop', 'zh-TW': '迴圈中的 fork()' } },
  { id: 'execwait', label: { en: 'fork + exec + wait', 'zh-TW': 'fork + exec + wait' } },
  { id: 'zombie', label: { en: 'Zombie process', 'zh-TW': '殭屍行程' } },
  { id: 'orphan', label: { en: 'Orphan process', 'zh-TW': '孤兒行程' } },
];
