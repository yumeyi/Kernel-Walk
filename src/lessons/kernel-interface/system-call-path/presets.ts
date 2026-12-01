import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  {
    id: 'ok',
    label: { en: 'write(1, "hi\\n", 3) succeeds', 'zh-TW': 'write(1, "hi\\n", 3) 成功' },
  },
  {
    id: 'error',
    label: { en: 'write(99, …) fails with EBADF', 'zh-TW': 'write(99, …) 以 EBADF 失敗' },
  },
];
