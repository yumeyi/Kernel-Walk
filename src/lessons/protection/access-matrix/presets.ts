import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'basic',
    label: {
      en: 'Reading the matrix: access and domain switch',
      'zh-TW': '讀懂矩陣：存取與 domain 切換',
    },
    actions: [
      { kind: 'access', right: 'read', obj: 'F1' },
      { kind: 'access', right: 'write', obj: 'F2' },
      { kind: 'switch', to: 'D2' },
      { kind: 'access', right: 'write', obj: 'F2' },
      { kind: 'access', right: 'print', obj: 'printer' },
      { kind: 'access', right: 'read', obj: 'F1' },
      { kind: 'switch', to: 'D1' },
    ],
  },
  {
    id: 'copy',
    label: {
      en: 'Copy right (*): lend a right, but not onward',
      'zh-TW': 'copy 權利（*）：借出權利，但不能轉借',
    },
    actions: [
      { kind: 'copy', right: 'read', obj: 'F3', to: 'D2' },
      { kind: 'switch', to: 'D2' },
      { kind: 'access', right: 'read', obj: 'F3' },
      { kind: 'copy', right: 'read', obj: 'F3', to: 'D3' },
      { kind: 'switch', to: 'D3' },
      { kind: 'switch', to: 'D1' },
    ],
  },
  {
    id: 'owner-control',
    label: {
      en: 'Owner and control: who can change the matrix',
      'zh-TW': 'owner 與 control：誰能修改矩陣',
    },
    actions: [
      { kind: 'grant', right: 'write', obj: 'F1', to: 'D3', copyable: false },
      { kind: 'grant', right: 'write', obj: 'F2', to: 'D3', copyable: false },
      { kind: 'switch', to: 'D2' },
      { kind: 'grant', right: 'write', obj: 'F2', to: 'D3', copyable: false },
      { kind: 'delete', right: 'read', obj: 'F3', from: 'D3' },
      { kind: 'switch', to: 'D3' },
      { kind: 'access', right: 'read', obj: 'F3' },
      { kind: 'grant', right: 'read', obj: 'F3', to: 'D3', copyable: false },
      { kind: 'access', right: 'read', obj: 'F3' },
    ],
  },
];
