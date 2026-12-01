import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'syscall', label: { en: 'System call', 'zh-TW': '系統呼叫' } },
  { id: 'interrupt', label: { en: 'Timer interrupt', 'zh-TW': '計時器中斷' } },
  {
    id: 'privileged',
    label: { en: 'Privileged instruction in user mode', 'zh-TW': '在使用者模式執行特權指令' },
  },
];
