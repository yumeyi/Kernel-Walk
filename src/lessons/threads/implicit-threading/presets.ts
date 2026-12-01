import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: Input;
}

const base: Input = {
  mode: 'pool',
  workers: 2,
  n: 10,
  gap: 2,
  cost: 3,
  create: 2,
  pattern: 'uniform',
  schedule: 'static',
  chunk: 1,
  threshold: 4,
};

export const PRESETS: Preset[] = [
  {
    id: 'pool-steady',
    label: { en: 'Pool of 2, a request every 2 ticks', 'zh-TW': '池大小 2，每 2 單位時間一個請求' },
    input: base,
  },
  {
    id: 'pool-burst',
    label: {
      en: 'A burst: 8 requests at once, pool of 2',
      'zh-TW': '突發：8 個請求同時到達，池大小 2',
    },
    input: { ...base, n: 8, gap: 0 },
  },
  {
    id: 'per-request',
    label: {
      en: 'Thread per request (creation costs 2 ticks)',
      'zh-TW': '每個請求一個執行緒（建立要 2 單位時間）',
    },
    input: { ...base, mode: 'perRequest', n: 6, gap: 1, create: 2 },
  },
  {
    id: 'for-static',
    label: { en: 'parallel for, static, growing costs', 'zh-TW': 'parallel for，static，成本遞增' },
    input: {
      ...base,
      mode: 'parallelFor',
      workers: 3,
      n: 12,
      pattern: 'increasing',
      schedule: 'static',
    },
  },
  {
    id: 'for-dynamic',
    label: {
      en: 'parallel for, dynamic, growing costs',
      'zh-TW': 'parallel for，dynamic，成本遞增',
    },
    input: {
      ...base,
      mode: 'parallelFor',
      workers: 3,
      n: 12,
      pattern: 'increasing',
      schedule: 'dynamic',
      chunk: 1,
    },
  },
  {
    id: 'fork-join',
    label: {
      en: 'Fork-join sum of 16 numbers, threshold 4',
      'zh-TW': 'Fork-join 加總 16 個數，門檻 4',
    },
    input: { ...base, mode: 'forkJoin', workers: 4, n: 16, threshold: 4 },
  },
];
