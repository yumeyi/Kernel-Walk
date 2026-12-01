import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

const base: Input = {
  memoryMB: 4096,
  bandwidthMBps: 1000,
  dirtyMBps: 200,
  thresholdMB: 50,
  maxRounds: 30,
  throttlePct: 0,
};

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'typical',
    label: {
      en: 'Typical: 4 GB VM, light writes — converges in 3 rounds',
      'zh-TW': '典型：4 GB 的 VM、寫入不多——3 輪就收斂',
    },
    input: base,
  },
  {
    id: 'busy',
    label: {
      en: 'Busy guest: converges slowly, hits the round limit',
      'zh-TW': '忙碌的客體：收斂很慢，撞到輪數上限',
    },
    input: { ...base, dirtyMBps: 900 },
  },
  {
    id: 'never',
    label: {
      en: 'Dirties memory faster than the network: never converges',
      'zh-TW': '改寫記憶體的速度比網路還快：永遠不會收斂',
    },
    input: { ...base, dirtyMBps: 1200 },
  },
  {
    id: 'throttle',
    label: {
      en: 'Auto-converge: throttle the guest so the copy can catch up',
      'zh-TW': 'Auto-converge：讓客體慢下來，複製才追得上',
    },
    input: { ...base, dirtyMBps: 1200, throttlePct: 60 },
  },
];
