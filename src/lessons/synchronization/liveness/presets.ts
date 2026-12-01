import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  scenario: ScenarioId;
  fix: boolean;
}

export const PRESETS: Preset[] = [
  {
    id: 'inversion',
    label: {
      en: 'Priority inversion: M delays H by running while L holds H’s lock',
      'zh-TW': '優先權反轉：L 握著 H 要的鎖時，M 一直在執行，拖慢了 H',
    },
    scenario: 'inversion',
    fix: false,
  },
  {
    id: 'inheritance',
    label: {
      en: 'Priority inheritance: L borrows H’s priority and finishes quickly',
      'zh-TW': '優先權繼承：L 借用 H 的優先權，很快做完',
    },
    scenario: 'inversion',
    fix: true,
  },
  {
    id: 'starvation',
    label: {
      en: 'Starvation: the low-priority task waits until all other work is done',
      'zh-TW': '飢餓：低優先權工作要等到所有其他工作都做完才執行',
    },
    scenario: 'starvation',
    fix: false,
  },
  {
    id: 'aging',
    label: {
      en: 'Aging: a long wait raises its priority until it gets the CPU',
      'zh-TW': '老化：等待越久優先權越高，直到它拿到 CPU',
    },
    scenario: 'starvation',
    fix: true,
  },
];
