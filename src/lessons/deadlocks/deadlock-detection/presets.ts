import type { Localized } from '@/i18n/locales';
import type { DetInput, Recovery } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: DetInput;
  recovery: Recovery;
  /** Whether the initial state is deadlocked (checked by the engine test). */
  deadlock: boolean;
}

/* 5 processes, 3 types (A = 4, B = 6, C = 6 instances); project-chosen values. */
const BASE: DetInput = {
  allocation: [
    [1, 1, 2],
    [1, 2, 0],
    [0, 2, 1],
    [1, 1, 2],
    [1, 0, 1],
  ],
  request: [
    [2, 2, 2],
    [1, 1, 0],
    [2, 0, 1],
    [0, 0, 0],
    [0, 2, 1],
  ],
  available: [0, 0, 0],
};

/** BASE with P1's request replaced. */
const clone = (req1: number[]): DetInput => {
  const d = structuredClone(BASE);
  d.request[1] = req1;
  return d;
};

export const PRESETS: Preset[] = [
  {
    id: 'free',
    label: {
      en: 'Five processes, three resource types: no deadlock',
      'zh-TW': '5 個行程、3 種資源：沒有死結',
    },
    input: clone([1, 1, 0]),
    recovery: 'none',
    deadlock: false,
  },
  {
    id: 'deadlock',
    label: {
      en: 'P1 asks for one more A: P0, P1, P2 and P4 are deadlocked',
      'zh-TW': 'P1 多要一個 A：P0、P1、P2、P4 死結',
    },
    input: clone([2, 1, 0]),
    recovery: 'none',
    deadlock: true,
  },
  {
    id: 'abort-one',
    label: {
      en: 'Recover by aborting one victim at a time',
      'zh-TW': '一次中止一個犧牲者來復原',
    },
    input: clone([2, 1, 0]),
    recovery: 'abortOne',
    deadlock: true,
  },
  {
    id: 'abort-all',
    label: {
      en: 'Recover by aborting every deadlocked process',
      'zh-TW': '中止所有死結的行程來復原',
    },
    input: clone([2, 1, 0]),
    recovery: 'abortAll',
    deadlock: true,
  },
];
