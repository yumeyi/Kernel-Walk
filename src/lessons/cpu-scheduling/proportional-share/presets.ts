import type { Localized } from '@/i18n/locales';
import type { ShareInput } from './engine';

export interface SharePreset {
  id: string;
  label: Localized;
  input: ShareInput;
}

export const PRESETS: SharePreset[] = [
  {
    id: 'stride',
    label: {
      en: 'Stride: 200 / 80 / 400 tickets (5 : 2 : 10)',
      'zh-TW': '步幅排程：200 / 80 / 400 張票（5 : 2 : 10）',
    },
    input: {
      mode: 'stride',
      procs: [
        { id: 'P1', tickets: 200, group: 'A' },
        { id: 'P2', tickets: 80, group: 'A' },
        { id: 'P3', tickets: 400, group: 'B' },
      ],
      ticks: 20,
      seed: 42,
      groupWeights: { A: 50, B: 50 },
    },
  },
  {
    id: 'lottery-short',
    label: {
      en: 'Short lottery run (50/50 tickets, high variance)',
      'zh-TW': '短時間樂透（票數 1:1，隨機起伏大）',
    },
    input: {
      mode: 'lottery',
      procs: [
        { id: 'P1', tickets: 100, group: 'A' },
        { id: 'P2', tickets: 100, group: 'B' },
      ],
      ticks: 12,
      seed: 7,
      groupWeights: { A: 50, B: 50 },
    },
  },
  {
    id: 'lottery-long',
    label: {
      en: 'Longer lottery run (60 ticks converge toward target)',
      'zh-TW': '較長樂透（60 個配額逐漸收斂至目標比例）',
    },
    input: {
      mode: 'lottery',
      procs: [
        { id: 'P1', tickets: 200, group: 'A' },
        { id: 'P2', tickets: 80, group: 'A' },
        { id: 'P3', tickets: 400, group: 'B' },
      ],
      ticks: 60,
      seed: 16,
      groupWeights: { A: 50, B: 50 },
    },
  },
  {
    id: 'fair-share-groups',
    label: {
      en: 'Fair-share groups (1 task in A vs 3 tasks in B)',
      'zh-TW': '公平分享群組（A 組 1 行程 vs B 組 3 行程）',
    },
    input: {
      mode: 'fair-share',
      procs: [
        { id: 'P1', tickets: 100, group: 'A' },
        { id: 'P2', tickets: 100, group: 'B' },
        { id: 'P3', tickets: 100, group: 'B' },
        { id: 'P4', tickets: 100, group: 'B' },
      ],
      ticks: 24,
      seed: 42,
      groupWeights: { A: 50, B: 50 },
    },
  },
];
