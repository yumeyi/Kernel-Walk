import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'gate',
    label: {
      en: 'Rings: fault, then enter through a call gate',
      'zh-TW': 'Protection ring：先觸發錯誤，再經 call gate 進入',
    },
    actions: [
      { kind: 'touch', target: 'user' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'jump', ring: 0 },
      { kind: 'call', gate: 'syscall' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'touch', target: 'user' },
      { kind: 'ret' },
      { kind: 'touch', target: 'kmem' },
    ],
  },
  {
    id: 'setuid',
    label: {
      en: 'setuid: a user changes a root-owned file safely',
      'zh-TW': 'setuid：一般使用者安全地修改 root 的檔案',
    },
    actions: [
      { kind: 'read', file: 'shadow' },
      { kind: 'exec', prog: 'ls' },
      { kind: 'read', file: 'shadow' },
      { kind: 'ret' },
      { kind: 'exec', prog: 'passwd' },
      { kind: 'read', file: 'shadow' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'ret' },
      { kind: 'read', file: 'shadow' },
    ],
  },
  {
    id: 'nested',
    label: {
      en: 'Nested rings: driver gate, then system-call gate',
      'zh-TW': '巢狀的 ring：先進驅動程式 gate，再進系統呼叫 gate',
    },
    actions: [
      { kind: 'call', gate: 'driver' },
      { kind: 'touch', target: 'drv' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'call', gate: 'syscall' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'call', gate: 'driver' },
      { kind: 'ret' },
      { kind: 'ret' },
      { kind: 'ret' },
    ],
  },
];
