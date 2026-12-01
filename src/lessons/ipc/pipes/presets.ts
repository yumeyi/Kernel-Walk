import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'basic', label: { en: 'Parent → child pipe', 'zh-TW': '父行程到子行程的 pipe' } },
  { id: 'leak', label: { en: 'The forgotten close()', 'zh-TW': '忘了 close()' } },
  { id: 'shell', label: { en: 'ls | wc -l', 'zh-TW': 'ls | wc -l' } },
  { id: 'fifo', label: { en: 'Named pipe (FIFO)', 'zh-TW': 'Named pipe（FIFO）' } },
  { id: 'sigpipe', label: { en: 'Writing with no reader', 'zh-TW': '沒有讀取端時寫入' } },
  { id: 'nonblock', label: { en: 'Non-blocking writes', 'zh-TW': '非阻塞寫入' } },
];
