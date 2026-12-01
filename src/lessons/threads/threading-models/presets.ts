import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: Input;
}

const cio = [
  { kind: 'cpu', len: 3 },
  { kind: 'io', len: 4 },
  { kind: 'cpu', len: 3 },
] as const;
const mk = (bursts: readonly { kind: 'cpu' | 'io'; len: number }[], bound = false) => ({
  bursts: bursts.map((b) => ({ ...b })),
  bound,
});

export const PRESETS: Preset[] = [
  {
    id: 'blocking',
    label: {
      en: 'Three threads that call read() (many-to-one)',
      'zh-TW': '三個會呼叫 read() 的執行緒（多對一）',
    },
    input: { model: 'manyToOne', cores: 2, pool: 2, threads: [mk(cio), mk(cio), mk(cio)] },
  },
  {
    id: 'parallel',
    label: {
      en: 'Four compute-bound threads on 4 cores (one-to-one)',
      'zh-TW': '四個純運算執行緒、4 個 CPU 核心（一對一）',
    },
    input: {
      model: 'oneToOne',
      cores: 4,
      pool: 2,
      threads: Array.from({ length: 4 }, () => mk([{ kind: 'cpu', len: 6 }])),
    },
  },
  {
    id: 'pool',
    label: {
      en: 'Five I/O-heavy threads on a pool of 2 (many-to-many)',
      'zh-TW': '五個大量 I/O 的執行緒、池中 2 個（多對多）',
    },
    input: {
      model: 'manyToMany',
      cores: 2,
      pool: 2,
      threads: Array.from({ length: 5 }, () =>
        mk([
          { kind: 'cpu', len: 2 },
          { kind: 'io', len: 5 },
          { kind: 'cpu', len: 2 },
        ]),
      ),
    },
  },
  {
    id: 'bound',
    label: {
      en: 'A bound UI thread next to blocking workers (two-level)',
      'zh-TW': '綁定的介面執行緒與阻塞的工作執行緒（雙層）',
    },
    input: {
      model: 'twoLevel',
      cores: 2,
      pool: 1,
      threads: [
        mk(
          [
            { kind: 'cpu', len: 1 },
            { kind: 'io', len: 1 },
            { kind: 'cpu', len: 1 },
            { kind: 'io', len: 1 },
            { kind: 'cpu', len: 1 },
          ],
          true,
        ),
        mk([
          { kind: 'io', len: 6 },
          { kind: 'cpu', len: 2 },
        ]),
        mk([
          { kind: 'io', len: 6 },
          { kind: 'cpu', len: 2 },
        ]),
      ],
    },
  },
];
