import type { Localized } from '@/i18n/locales';
import { parseOps, type RaidInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: RaidInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'raid5-write',
    label: { en: 'RAID 5: a small write costs 4 I/Os', 'zh-TW': 'RAID 5：一次小型寫入要 4 次 I/O' },
    input: { level: 'raid5', disks: 4, ops: parseOps('w4=10 r4') },
  },
  {
    id: 'raid5-rebuild',
    label: {
      en: 'RAID 5: a disk fails, reads still work, then it is rebuilt',
      'zh-TW': 'RAID 5：一顆磁碟故障，讀取仍可運作，然後重建',
    },
    input: { level: 'raid5', disks: 4, ops: parseOps('f1 r1 r4 w1=7 rb1 r1') },
  },
  {
    id: 'raid5-two',
    label: { en: 'RAID 5 cannot survive two failures', 'zh-TW': 'RAID 5 撐不過兩顆磁碟故障' },
    input: { level: 'raid5', disks: 4, ops: parseOps('f0 f2 r0') },
  },
  {
    id: 'raid6-two',
    label: { en: 'RAID 6 survives two failures', 'zh-TW': 'RAID 6 撐得過兩顆磁碟故障' },
    input: { level: 'raid6', disks: 5, ops: parseOps('w1=5 f0 f3 r2 r1 rb0 rb3') },
  },
  {
    id: 'mirror',
    label: { en: 'RAID 10: mirrored pairs', 'zh-TW': 'RAID 10：鏡像配對' },
    input: { level: 'raid10', disks: 4, ops: parseOps('w2=11 f1 r0 rb1') },
  },
];
