import type { Localized } from '@/i18n/locales';
import type { Action, Mode } from './engine';

const w = (target: string): Action => ({ kind: 'write', target });
const lfsFill: Action[] = [
  w('f1.0'),
  w('f1.1'),
  w('f2.0'),
  w('f2.1'),
  w('f3.0'),
  w('f3.1'),
  w('f4.0'),
  w('f4.1'),
  w('f1.0'),
  w('f1.1'),
  w('f2.0'),
  w('f2.1'),
];

export const PRESETS: { id: string; mode: Mode; label: Localized; actions: Action[] }[] = [
  {
    id: 'cow-path',
    mode: 'cow',
    label: {
      en: 'COW: one update copies the path to the root',
      'zh-TW': '寫入時複製：一次更新會複製通往根的路徑',
    },
    actions: [w('a1'), w('b2')],
  },
  {
    id: 'cow-snapshot',
    mode: 'cow',
    label: {
      en: 'COW: snapshots are free, dropping them frees space',
      'zh-TW': '寫入時複製：快照不花成本，刪除快照會釋放空間',
    },
    actions: [{ kind: 'snapshot' }, w('a1'), w('a1'), w('b1'), { kind: 'drop', snap: 1 }],
  },
  {
    id: 'lfs-append',
    mode: 'lfs',
    label: {
      en: 'Log-structured: rewrites go to the head, leaving dead blocks',
      'zh-TW': 'Log-structured：改寫都寫到日誌頭，留下死區塊',
    },
    actions: [w('f1.0'), w('f1.1'), w('f2.0')],
  },
  {
    id: 'lfs-clean',
    mode: 'lfs',
    label: {
      en: 'Log-structured: the log nearly fills and the cleaner runs',
      'zh-TW': 'Log-structured：日誌快滿了，清理程式開始運作',
    },
    actions: [
      ...lfsFill,
      w('f3.0'),
      { kind: 'clean' },
      { kind: 'clean' },
      // Two more overwrites leave a segment with a mix of live and dead blocks; the next clean must copy the live ones.
      w('f3.1'),
      w('f4.0'),
      { kind: 'clean' },
      { kind: 'clean' },
    ],
  },
  {
    id: 'empty',
    mode: 'cow',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    actions: [],
  },
];
