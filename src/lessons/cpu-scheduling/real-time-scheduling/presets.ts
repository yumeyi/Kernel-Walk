import type { Localized } from '@/i18n/locales';
import type { RtInput } from './engine';

export interface RtPreset {
  id: string;
  label: Localized;
  input: RtInput;
}

export const PRESETS: RtPreset[] = [
  {
    id: 'rm-exceeds-bound',
    label: {
      en: 'RM succeeds despite U ≈ 0.92 > 0.780 bound',
      'zh-TW': 'RM 在 U ≈ 0.92 > 0.780 上限下仍可成功排程',
    },
    input: {
      mode: 'rm',
      tasks: [
        { id: 'T1', period: 3, exec: 1 },
        { id: 'T2', period: 4, exec: 1 },
        { id: 'T3', period: 12, exec: 4 },
      ],
      interruptLatencyUs: 4,
      dispatchLatencyUs: 6,
    },
  },
  {
    id: 'rm-miss',
    label: {
      en: 'RM misses deadline: (10, 5) + (16, 7)',
      'zh-TW': 'RM 錯過截止時間：(10, 5) + (16, 7)',
    },
    input: {
      mode: 'rm',
      tasks: [
        { id: 'T1', period: 10, exec: 5 },
        { id: 'T2', period: 16, exec: 7 },
      ],
      interruptLatencyUs: 4,
      dispatchLatencyUs: 6,
    },
  },
  {
    id: 'edf-saves',
    label: {
      en: 'EDF rescues (10, 5) + (16, 7) with 0 misses',
      'zh-TW': 'EDF 成功拯救 (10, 5) + (16, 7) 零次錯過',
    },
    input: {
      mode: 'edf',
      tasks: [
        { id: 'T1', period: 10, exec: 5 },
        { id: 'T2', period: 16, exec: 7 },
      ],
      interruptLatencyUs: 4,
      dispatchLatencyUs: 6,
    },
  },
  {
    id: 'overloaded',
    label: {
      en: 'Overloaded U = 1.10 > 1.0 (even EDF misses)',
      'zh-TW': '過載 U = 1.10 > 1.0（連 EDF 也無法排程）',
    },
    input: {
      mode: 'edf',
      tasks: [
        { id: 'T1', period: 4, exec: 2 },
        { id: 'T2', period: 5, exec: 3 },
      ],
      interruptLatencyUs: 4,
      dispatchLatencyUs: 6,
    },
  },
];
