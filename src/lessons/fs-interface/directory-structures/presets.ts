import type { Localized } from '@/i18n/locales';
import type { Op, Structure } from './engine';

export interface Scenario {
  id: Structure;
  label: Localized;
  ops: Op[];
}

export const PRESETS: Scenario[] = [
  {
    id: 'single',
    label: { en: 'Single-level', 'zh-TW': '單層' },
    ops: [
      { op: 'create', path: '/report.txt' },
      { op: 'create', path: '/notes.txt' },
      { op: 'create', path: '/report.txt' },
      { op: 'mkdir', path: '/docs' },
      { op: 'lookup', path: '/notes.txt' },
    ],
  },
  {
    id: 'two',
    label: { en: 'Two-level', 'zh-TW': '兩層' },
    ops: [
      { op: 'mkdir', path: '/alice' },
      { op: 'mkdir', path: '/bob' },
      { op: 'create', path: '/alice/report.txt' },
      { op: 'create', path: '/bob/report.txt' },
      { op: 'mkdir', path: '/alice/work' },
      { op: 'lookup', path: '/bob/report.txt' },
    ],
  },
  {
    id: 'tree',
    label: { en: 'Tree', 'zh-TW': '樹狀' },
    ops: [
      { op: 'mkdir', path: '/usr' },
      { op: 'mkdir', path: '/usr/bin' },
      { op: 'create', path: '/usr/bin/ls' },
      { op: 'lookup', path: '/usr/bin/ls' },
      { op: 'cd', path: '/usr' },
      { op: 'lookup', path: 'bin/ls' },
      { op: 'rm', path: '/usr/bin' },
      { op: 'rm', path: '/usr/bin/ls' },
      { op: 'rm', path: '/usr/bin' },
    ],
  },
  {
    id: 'acyclic',
    label: { en: 'Acyclic graph', 'zh-TW': '無環圖' },
    ops: [
      { op: 'mkdir', path: '/proj' },
      { op: 'mkdir', path: '/home' },
      { op: 'create', path: '/proj/report.txt' },
      { op: 'link', path: '/home/report.txt', target: '/proj/report.txt' },
      { op: 'lookup', path: '/home/report.txt' },
      { op: 'link', path: '/proj/up', target: '/' },
      { op: 'rm', path: '/proj/report.txt' },
      { op: 'rm', path: '/home/report.txt' },
    ],
  },
  {
    id: 'general',
    label: { en: 'General graph (cycles)', 'zh-TW': '一般圖（有環）' },
    ops: [
      { op: 'mkdir', path: '/a' },
      { op: 'mkdir', path: '/a/b' },
      { op: 'link', path: '/a/b/back', target: '/a' },
      { op: 'lookup', path: '/a/b/back/b' },
      { op: 'rm', path: '/a' },
      { op: 'gc' },
    ],
  },
];
