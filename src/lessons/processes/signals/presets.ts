import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'default', label: { en: 'Default action (Ctrl-C)', 'zh-TW': '預設動作（Ctrl-C）' } },
  { id: 'handler', label: { en: 'Custom handler', 'zh-TW': '自訂處理常式' } },
  { id: 'blocked', label: { en: 'Blocked and pending', 'zh-TW': '被阻擋與待處理' } },
  { id: 'kill', label: { en: 'SIGKILL', 'zh-TW': 'SIGKILL' } },
];
