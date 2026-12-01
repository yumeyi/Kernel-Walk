import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

const r = (core: number): Action => ({ kind: 'read', core });
const w = (core: number): Action => ({ kind: 'write', core });

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'private',
    label: {
      en: 'One core alone: the E → M write needs no bus traffic',
      'zh-TW': '只有一個 CPU 核心：E → M 的寫入不需要匯流排流量',
    },
    actions: [r(0), w(0), w(0), r(0)],
  },
  {
    id: 'share',
    label: { en: 'Two readers share the line', 'zh-TW': '兩個讀者共用這條 cache line' },
    actions: [r(0), r(1), r(0), r(1)],
  },
  {
    id: 'pingpong',
    label: {
      en: 'Ping-pong: two cores keep writing (false sharing)',
      'zh-TW': '乒乓：兩個 CPU 核心不斷寫入（偽共享）',
    },
    actions: [w(0), w(1), w(0), w(1), w(0), w(1)],
  },
  {
    id: 'producer',
    label: { en: 'Producer writes, consumer reads', 'zh-TW': '生產者寫入、消費者讀取' },
    actions: [w(0), r(1), w(0), r(1)],
  },
  { id: 'empty', label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' }, actions: [] },
];
