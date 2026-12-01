import type { Localized } from '@/i18n/locales';
import type { DiskInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: DiskInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'textbook',
    label: {
      en: 'Mixed queue 130, 41, 176, 62, 104, 19, 151, 90 (head at 85)',
      'zh-TW': '混合佇列 130, 41, 176, 62, 104, 19, 151, 90（磁頭在 85）',
    },
    input: {
      algorithm: 'sstf',
      cylinders: 200,
      head: 85,
      direction: 'down',
      requests: [130, 41, 176, 62, 104, 19, 151, 90],
    },
  },
  {
    id: 'edge-trip',
    label: {
      en: 'Requests clustered near the head: SCAN wastes a trip to the edge',
      'zh-TW': '請求都集中在磁頭附近：SCAN 白跑一趟到盡頭',
    },
    input: {
      algorithm: 'scan',
      cylinders: 200,
      head: 90,
      direction: 'up',
      requests: [95, 100, 105, 110, 115],
    },
  },
  {
    id: 'far-request',
    label: {
      en: 'One far request: SSTF leaves it for last',
      'zh-TW': '有一個很遠的請求：SSTF 把它留到最後',
    },
    input: {
      algorithm: 'sstf',
      cylinders: 200,
      head: 100,
      direction: 'up',
      requests: [199, 101, 99, 102, 98, 103, 97],
    },
  },
  {
    id: 'blank',
    label: { en: 'Empty queue (add your own requests)', 'zh-TW': '空佇列（自己加入請求）' },
    input: { algorithm: 'fcfs', cylinders: 200, head: 100, direction: 'up', requests: [] },
  },
];
