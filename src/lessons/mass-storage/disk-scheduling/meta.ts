import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'disk-scheduling',
  chapter: 'mass-storage',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Disk Scheduling', 'zh-TW': '磁碟排程' },
  summary: {
    en: 'Watch the disk head sweep across the cylinders under FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK, and compare the total head movement.',
    'zh-TW':
      '觀察磁頭在 FCFS、SSTF、SCAN、C-SCAN、LOOK 與 C-LOOK 下掃過各磁柱的路徑，並比較總移動距離。',
  },
  tags: ['disk', 'scheduling', 'fcfs', 'sstf', 'scan', 'c-scan', 'look', 'seek', '磁碟', '排程'],
  prerequisites: ['hdd'],
  references: [
    'Linux kernel documentation — Block layer: mq-deadline, BFQ, Kyber, none',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 37 (Hard Disk Drives), §37.5 (Disk Scheduling)',
  ],
};

export default meta;
