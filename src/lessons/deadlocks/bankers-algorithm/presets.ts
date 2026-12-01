import type { Localized } from '@/i18n/locales';
import type { BankerInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: BankerInput;
}

const BASE: BankerInput = {
  allocation: [
    [1, 0, 1],
    [2, 1, 0],
    [0, 2, 1],
    [3, 0, 2],
    [1, 1, 0],
  ],
  max: [
    [5, 3, 3],
    [3, 2, 2],
    [2, 4, 4],
    [6, 1, 4],
    [3, 3, 2],
  ],
  available: [2, 2, 3],
  request: null,
};

const clone = (over: Partial<BankerInput>): BankerInput => ({
  ...structuredClone(BASE),
  ...over,
});

export const PRESETS: Preset[] = [
  {
    id: 'safe',
    label: {
      en: 'Five processes, three resource types: is it safe?',
      'zh-TW': '5 個行程、3 種資源：這個狀態安全嗎？',
    },
    input: clone({}),
  },
  {
    id: 'grant',
    label: {
      en: 'P2 requests (0, 2, 1): granted',
      'zh-TW': 'P2 請求 (0, 2, 1)：核准',
    },
    input: clone({ request: { process: 2, amount: [0, 2, 1] } }),
  },
  {
    id: 'unsafe-request',
    label: {
      en: 'P3 requests (2, 0, 0): resources exist, but the result is unsafe',
      'zh-TW': 'P3 請求 (2, 0, 0)：資源夠，但結果不安全',
    },
    input: clone({ request: { process: 3, amount: [2, 0, 0] } }),
  },
  {
    id: 'unsafe-state',
    label: {
      en: 'Too few resources: an unsafe state',
      'zh-TW': '資源太少：不安全狀態',
    },
    input: clone({ available: [1, 1, 1] }),
  },
];
