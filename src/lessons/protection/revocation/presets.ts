import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'chain',
    label: {
      en: 'D2 passes its capability to D3; revoke D2',
      'zh-TW': 'D2 把 capability 轉給 D3；撤銷 D2',
    },
    actions: [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D2', to: 'D3' },
      { kind: 'grant', from: 'D1', to: 'D4' },
      { kind: 'revoke', target: 'D2' },
      { kind: 'use', dom: 'D2' },
      { kind: 'use', dom: 'D3' },
      { kind: 'use', dom: 'D4' },
      { kind: 'tick' },
      { kind: 'use', dom: 'D3' },
      { kind: 'reacquire', dom: 'D2' },
      { kind: 'reacquire', dom: 'D3' },
      { kind: 'reacquire', dom: 'D4' },
      { kind: 'use', dom: 'D3' },
    ],
  },
  {
    id: 'all',
    label: {
      en: 'Revoke everyone at once',
      'zh-TW': '一次撤銷所有人',
    },
    actions: [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D3' },
      { kind: 'grant', from: 'D1', to: 'D4' },
      { kind: 'revoke', target: 'all' },
      { kind: 'use', dom: 'D2' },
      { kind: 'use', dom: 'D1' },
      { kind: 'tick' },
      { kind: 'use', dom: 'D3' },
      { kind: 'reacquire', dom: 'D3' },
      { kind: 'use', dom: 'D3' },
    ],
  },
  {
    id: 'one',
    label: {
      en: 'Revoke only D4 (no copies)',
      'zh-TW': '只撤銷 D4（沒有副本）',
    },
    actions: [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D4' },
      { kind: 'revoke', target: 'D4' },
      { kind: 'use', dom: 'D4' },
      { kind: 'use', dom: 'D2' },
    ],
  },
];
