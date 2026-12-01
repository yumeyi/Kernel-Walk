import type { Localized } from '@/i18n/locales';
import { parseBuddyOps, type BuddyInput } from './buddy';
import { parseSlabOps, type SlabInput } from './slab';

export interface BuddyPreset {
  id: string;
  label: Localized;
  input: BuddyInput;
}
export interface SlabPreset {
  id: string;
  label: Localized;
  input: SlabInput;
}

export const BUDDY_PRESETS: BuddyPreset[] = [
  {
    id: 'classic',
    label: {
      en: '9 KB, 45 KB, 12 KB, then free in turn',
      'zh-TW': '9 KB、45 KB、12 KB，再依序釋放',
    },
    input: {
      ops: parseBuddyOps('alloc A 9, alloc B 45, alloc C 12, free A, free C, free B'),
    },
  },
  {
    id: 'fragmentation',
    label: {
      en: 'Free memory scattered: a big request fails',
      'zh-TW': '空閒記憶體太零散：大請求失敗',
    },
    input: {
      ops: parseBuddyOps(
        'alloc A 64, alloc B 64, alloc C 64, alloc D 64, free A, free C, alloc E 128',
      ),
    },
  },
  {
    id: 'internal',
    label: { en: 'Just over a power of two wastes half', 'zh-TW': '略大於 2 的冪次，浪費近一半' },
    input: { ops: parseBuddyOps('alloc A 33, alloc B 65, alloc C 5') },
  },
];

export const SLAB_PRESETS: SlabPreset[] = [
  {
    id: 'classic',
    label: { en: 'Fill, free and reuse slabs', 'zh-TW': '填滿、釋放並重用 slab' },
    input: {
      ops: parseSlabOps(
        'new a, new b, new c, new d, new e, del b, new f, del a, del c, del d, del e, del f, new g',
      ),
    },
  },
  {
    id: 'reap',
    label: { en: 'Empty slabs stay cached until reap', 'zh-TW': '空的 slab 會留著，直到 reap' },
    input: {
      ops: parseSlabOps(
        'new a, new b, new c, new d, new e, del a, del b, del c, del d, reap, new f',
      ),
    },
  },
];

/** All presets of both modes (the registry checks this export). */
export const PRESETS = [...BUDDY_PRESETS, ...SLAB_PRESETS];
