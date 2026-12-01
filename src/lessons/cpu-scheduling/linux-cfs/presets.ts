import type { Localized } from '@/i18n/locales';
import type { CfsInput } from './engine';

export interface CfsPreset {
  id: string;
  label: Localized;
  input: CfsInput;
}

export const PRESETS: CfsPreset[] = [
  {
    id: 'cfs-nice',
    label: {
      en: 'CFS nice weights (−5 vs 0 vs +5)',
      'zh-TW': 'CFS nice 權重比例（−5 對 0 對 +5）',
    },
    input: {
      mode: 'cfs',
      tasks: [
        { id: 'P1', nice: -5, arrival: 0, slice: 3 },
        { id: 'P2', nice: 0, arrival: 0, slice: 3 },
        { id: 'P3', nice: 5, arrival: 0, slice: 3 },
      ],
      ticks: 24,
    },
  },
  {
    id: 'cfs-wakeup',
    label: {
      en: 'CFS late arrival joins at min_vruntime',
      'zh-TW': 'CFS 較晚加入者從 min_vruntime 起算',
    },
    input: {
      mode: 'cfs',
      tasks: [
        { id: 'P1', nice: 0, arrival: 0, slice: 3 },
        { id: 'P2', nice: 0, arrival: 6, slice: 3 },
      ],
      ticks: 20,
    },
  },
  {
    id: 'eevdf-latency',
    label: {
      en: 'EEVDF custom slice: short slice wins early deadlines',
      'zh-TW': 'EEVDF 短配額請求（slice=1 vs 6）搶先取得虛擬截止時間',
    },
    input: {
      mode: 'eevdf',
      tasks: [
        { id: 'P1', nice: 0, arrival: 0, slice: 1 },
        { id: 'P2', nice: 0, arrival: 0, slice: 6 },
      ],
      ticks: 24,
    },
  },
  {
    id: 'eevdf-eligible',
    label: {
      en: 'EEVDF eligibility (lag ≥ 0) + nice weights',
      'zh-TW': 'EEVDF 合格性過濾（lag ≥ 0）與權重分配',
    },
    input: {
      mode: 'eevdf',
      tasks: [
        { id: 'P1', nice: -5, arrival: 0, slice: 2 },
        { id: 'P2', nice: 0, arrival: 0, slice: 2 },
        { id: 'P3', nice: 5, arrival: 0, slice: 4 },
      ],
      ticks: 24,
    },
  },
];
