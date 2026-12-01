import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'raid',
  chapter: 'mass-storage',
  order: 60,
  type: 'sim',
  level: 2,
  title: { en: 'RAID', 'zh-TW': 'RAID' },
  summary: {
    en: 'See how RAID 0, 1, 5, 6 and 10 spread data and parity over disks, count the I/Os a small write costs, fail a disk and rebuild it with XOR.',
    'zh-TW':
      '觀察 RAID 0、1、5、6 與 10 如何把資料與同位檢查分散到各顆磁碟、算出一次小型寫入要幾次 I/O，並讓一顆磁碟故障後用 XOR 重建。',
  },
  tags: [
    'RAID',
    'striping',
    'mirroring',
    'parity',
    'XOR',
    'rebuild',
    'small write problem',
    '條帶化',
    '鏡像',
    '同位檢查',
  ],
  prerequisites: ['hdd'],
  references: [
    'Patterson, Gibson, Katz — A Case for Redundant Arrays of Inexpensive Disks (RAID), SIGMOD 1988',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 38 (Redundant Arrays of Inexpensive Disks)',
  ],
};

export default meta;
