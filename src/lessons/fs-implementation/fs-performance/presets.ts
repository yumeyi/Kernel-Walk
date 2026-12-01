import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'scan-plain',
    label: { en: 'Sequential scan, no read-ahead', 'zh-TW': '循序掃描，沒有預讀' },
    input: { workload: 'scan', cache: 8, readAhead: 0, freeBehind: false, write: 'sync' },
  },
  {
    id: 'scan-ra',
    label: { en: 'Sequential scan with read-ahead 4', 'zh-TW': '循序掃描，預讀 4 個區塊' },
    input: { workload: 'scan', cache: 8, readAhead: 4, freeBehind: false, write: 'sync' },
  },
  {
    id: 'hot-scan',
    label: {
      en: 'Hot blocks + big scan: free-behind protects the cache',
      'zh-TW': '熱門區塊 + 大型掃描：用後即丟保護快取',
    },
    input: { workload: 'hotscan', cache: 4, readAhead: 0, freeBehind: true, write: 'sync' },
  },
  {
    id: 'rewrite-sync',
    label: { en: 'Rewriting blocks, synchronous writes', 'zh-TW': '重複改寫區塊，同步寫入' },
    input: { workload: 'rewrite', cache: 8, readAhead: 0, freeBehind: false, write: 'sync' },
  },
  {
    id: 'rewrite-async',
    label: { en: 'Rewriting blocks, write-back', 'zh-TW': '重複改寫區塊，write-back' },
    input: { workload: 'rewrite', cache: 8, readAhead: 0, freeBehind: false, write: 'async' },
  },
];
