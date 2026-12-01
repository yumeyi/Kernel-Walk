import type { Localized } from '@/i18n/locales';
import { loop, type CurveInput, type PffInput, type WsInput } from './engine';

export type Preset =
  | { id: string; label: Localized; mode: 'curve'; input: CurveInput }
  | { id: string; label: Localized; mode: 'workingset'; input: WsInput }
  | { id: string; label: Localized; mode: 'pff'; input: PffInput };

export const PRESETS: Preset[] = [
  {
    id: 'curve',
    label: {
      en: 'Utilization versus degree of multiprogramming (100 frames, 20 per process)',
      'zh-TW': '使用率與 degree of multiprogramming（100 個 frame、每個行程 20 個）',
    },
    mode: 'curve',
    input: { memory: 100, wss: 20, blockedPct: 60 },
  },
  {
    id: 'ws-phases',
    label: {
      en: 'Three processes whose broad phases overlap: demand exceeds 10 frames',
      'zh-TW': '三個行程的寬廣階段重疊：需求超過 10 個 frame',
    },
    mode: 'workingset',
    input: {
      delta: 6,
      frames: 10,
      procs: [
        [...loop([1, 2, 3], 4), ...loop([4, 5, 6, 7, 8, 9], 4), ...loop([1, 2], 4)],
        [...loop([10, 11], 6), ...loop([12, 13, 14, 15, 16, 17, 18], 3), ...loop([10, 11], 4)],
        loop([20, 21, 22], 14),
      ],
    },
  },
  {
    id: 'ws-quiet',
    label: {
      en: 'Same processes with 16 frames: no overload',
      'zh-TW': '同樣的行程、16 個 frame：沒有超載',
    },
    mode: 'workingset',
    input: {
      delta: 6,
      frames: 16,
      procs: [
        [...loop([1, 2, 3], 4), ...loop([4, 5, 6, 7, 8, 9], 4), ...loop([1, 2], 4)],
        [...loop([10, 11], 6), ...loop([12, 13, 14, 15, 16, 17, 18], 3), ...loop([10, 11], 4)],
        loop([20, 21, 22], 14),
      ],
    },
  },
  {
    id: 'pff',
    label: {
      en: 'PFF: the allocation grows for a broad phase and shrinks again',
      'zh-TW': 'PFF：配置在寬廣階段增加，之後又縮小',
    },
    mode: 'pff',
    input: {
      // the broad loop (5 pages) fits in the 5-reference window, so no frame is taken mid-phase
      refs: [...loop([1, 2], 8), ...loop([1, 2, 3, 4, 5], 7), ...loop([1, 2], 12)],
      lowerPct: 20,
      upperPct: 60,
      initialFrames: 2,
    },
  },
];

export const WS_PRESETS = PRESETS.filter(
  (p): p is Extract<Preset, { mode: 'workingset' }> => p.mode === 'workingset',
);
export const PFF_PRESETS = PRESETS.filter(
  (p): p is Extract<Preset, { mode: 'pff' }> => p.mode === 'pff',
);
