import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

const startAll: Action[] = [0, 1, 2, 3].map((vm) => ({ kind: 'start', vm }));
const demandAll = (delta: number): Action[] =>
  [0, 1, 2, 3].map((vm) => ({ kind: 'demand', vm, delta }));
const balloonAll = (delta: number): Action[] =>
  [0, 1, 2, 3].map((vm) => ({ kind: 'balloon', vm, delta }));

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'overcommit',
    label: {
      en: 'Overcommit: 150 % promised, little used',
      'zh-TW': '超額配置：承諾 150 %，實際用得很少',
    },
    actions: [...startAll, { kind: 'demand', vm: 0, delta: 1024 }],
  },
  {
    id: 'pressure',
    label: {
      en: 'Everyone gets busy: the host has to swap',
      'zh-TW': '每台都忙起來：主機只好交換',
    },
    actions: [...startAll, ...demandAll(2048)],
  },
  {
    id: 'balloon',
    label: {
      en: 'Ballooning takes back memory the guests no longer need',
      'zh-TW': 'Ballooning 收回客體已經不需要的記憶體',
    },
    actions: [...startAll, ...demandAll(2048), ...demandAll(-2048), ...balloonAll(1536)],
  },
  {
    id: 'ksm',
    label: {
      en: 'KSM merges identical pages; a write un-shares them',
      'zh-TW': 'KSM 合併相同的 page；寫入會取消共用',
    },
    actions: [
      { kind: 'start', vm: 0 },
      { kind: 'start', vm: 1 },
      { kind: 'start', vm: 2 },
      { kind: 'ksm', on: true },
      { kind: 'cow', vm: 1 },
      { kind: 'cow', vm: 1 },
    ],
  },
];
