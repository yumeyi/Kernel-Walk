import type { Localized } from '@/i18n/locales';
import type { IoInterfaceInput } from './engine';

export type DeviceClass = 'network' | 'char' | 'block';

export interface Preset {
  id: string;
  deviceClass: DeviceClass;
  label: Localized;
  input: IoInterfaceInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    deviceClass: 'network',
    label: {
      en: 'Classic socket overlap (async wins, 3 EAGAINs)',
      'zh-TW': '經典 socket 重疊（非同步勝出，非阻塞遇 3 次 EAGAIN）',
    },
    input: {
      deviceWait: 12,
      copyTime: 2,
      syscallCost: 1,
      pollInterval: 4,
      appWork: 12,
      buffers: 4,
    },
  },
  {
    id: 'spin-trap',
    deviceClass: 'char',
    label: {
      en: 'Non-blocking spin trap (no other work: 6 EAGAINs)',
      'zh-TW': '非阻塞自旋陷阱（無其他工作：浪費 6 次 EAGAIN）',
    },
    input: { deviceWait: 10, copyTime: 2, syscallCost: 1, pollInterval: 1, appWork: 0, buffers: 4 },
  },
  {
    id: 'data-ready',
    deviceClass: 'network',
    label: {
      en: 'Socket data already buffered (0 wait: O_NONBLOCK succeeds at once)',
      'zh-TW': 'socket 緩衝區已有資料（零等待：O_NONBLOCK 一次成功）',
    },
    input: { deviceWait: 0, copyTime: 2, syscallCost: 1, pollInterval: 4, appWork: 10, buffers: 3 },
  },
  {
    id: 'many-iovecs',
    deviceClass: 'block',
    label: {
      en: 'High syscall cost & 6 buffers (writev saves 15 ms)',
      'zh-TW': '高系統呼叫成本＋6 段緩衝區（writev 省下 15 ms）',
    },
    input: { deviceWait: 8, copyTime: 1, syscallCost: 3, pollInterval: 4, appWork: 10, buffers: 6 },
  },
];
