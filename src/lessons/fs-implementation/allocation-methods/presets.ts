import type { Localized } from '@/i18n/locales';
import type { Action, AllocInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: AllocInput;
}

const create = (name: string, size: number): Action => ({ kind: 'create', name, size });

export const PRESETS: Preset[] = [
  {
    id: 'random-read',
    label: {
      en: 'One 9-block file, then read block 8: how many disk accesses?',
      'zh-TW': '建立一個 9 個區塊的檔案，再讀第 8 塊：需要幾次磁碟存取？',
    },
    input: {
      method: 'linked',
      occupied: [],
      actions: [create('A', 9), { kind: 'read', name: 'A', block: 8 }],
    },
  },
  {
    id: 'fragmentation',
    label: {
      en: 'Delete files in the middle, then create a 10-block file',
      'zh-TW': '刪掉中間的檔案，再建立一個 10 個區塊的檔案',
    },
    input: {
      method: 'contiguous',
      occupied: [],
      actions: [
        create('A', 7),
        create('B', 7),
        create('C', 7),
        create('D', 5),
        { kind: 'delete', name: 'A' },
        { kind: 'delete', name: 'C' },
        create('E', 10),
      ],
    },
  },
  {
    id: 'grow',
    label: {
      en: 'Grow a file whose neighbor is in the way',
      'zh-TW': '擴充一個旁邊被別人擋住的檔案',
    },
    input: {
      method: 'contiguous',
      occupied: [],
      actions: [create('A', 3), create('B', 3), { kind: 'extend', name: 'A', blocks: 2 }],
    },
  },
  {
    id: 'blank',
    label: { en: 'Empty disk (do it yourself)', 'zh-TW': '空磁碟（自己操作）' },
    input: { method: 'contiguous', occupied: [], actions: [] },
  },
];
