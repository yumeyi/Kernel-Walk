import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'hard',
    label: {
      en: 'Hard links: two names, one inode, survives rm',
      'zh-TW': '硬連結：兩個名稱、一個 inode，rm 後仍存活',
    },
    actions: [
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'write', src: 'b' },
      { kind: 'rm', src: 'a' },
      { kind: 'cat', src: 'b' },
      { kind: 'rm', src: 'b' },
    ],
  },
  {
    id: 'dangling',
    label: {
      en: 'Symbolic link: rm the target and it dangles',
      'zh-TW': '符號連結：刪掉目標後就懸空',
    },
    actions: [
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'cat', src: 'b' },
      { kind: 'rm', src: 'a' },
      { kind: 'cat', src: 'b' },
    ],
  },
  {
    id: 'cp-vs-ln',
    label: {
      en: 'cp copies the data, ln shares it',
      'zh-TW': 'cp 複製資料，ln 共用資料',
    },
    actions: [
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'cp', src: 'a' },
      { kind: 'write', src: 'a' },
      { kind: 'cat', src: 'b' },
      { kind: 'cat', src: 'c' },
    ],
  },
  {
    id: 'loop',
    label: { en: 'A symbolic link loop (ELOOP)', 'zh-TW': '符號連結迴圈（ELOOP）' },
    actions: [
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'lns', src: 'b' },
      { kind: 'cat', src: 'b' },
    ],
  },
  { id: 'empty', label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' }, actions: [] },
];
