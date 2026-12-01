import type { Localized } from '@/i18n/locales';
import type { WorkloadId } from './engine';

export const PRESETS: { id: WorkloadId; label: Localized }[] = [
  {
    id: 'locality',
    label: { en: 'Good locality: A and B reused', 'zh-TW': '區域性好：A 與 B 一再使用' },
  },
  {
    id: 'scan',
    label: {
      en: 'No reuse: one pass over 10 blocks',
      'zh-TW': '沒有重複使用：把 10 個區塊掃過一遍',
    },
  },
  { id: 'writes', label: { en: 'Writes: copies become stale', 'zh-TW': '寫入：副本變成過期' } },
];
