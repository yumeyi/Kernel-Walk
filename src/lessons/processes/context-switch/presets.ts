import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'timer', label: { en: 'Timer preemption', 'zh-TW': '計時器搶占' } },
  { id: 'io', label: { en: 'Blocking read', 'zh-TW': '阻塞的 read' } },
  { id: 'thread', label: { en: 'Switch between threads', 'zh-TW': '執行緒之間的切換' } },
];
